import Foundation
import NaturalLanguage
import SQLite3
import Accelerate

struct Search: Codable { var q:String; var ids:[Int64] }
struct Matches: Codable { var scores:[String:Double]; var neural:Bool; var indexed:Int }
let file=CommandLine.arguments[1]
let arg=try JSONDecoder().decode(Search.self,from:FileHandle.standardInput.readDataToEndOfFile())
var conn:OpaquePointer?
guard sqlite3_open_v2(file,&conn,SQLITE_OPEN_READWRITE,nil)==SQLITE_OK else {exit(1)}
defer { sqlite3_close(conn) }
sqlite3_busy_timeout(conn,2000)
func exec(_ sql:String){ if sqlite3_exec(conn,sql,nil,nil,nil) != SQLITE_OK {exit(2)} }
func stmt(_ sql:String)->OpaquePointer {
 var s:OpaquePointer?
 guard sqlite3_prepare_v2(conn,sql,-1,&s,nil)==SQLITE_OK, let x=s else {exit(3)}
 return x
}
func text(_ s:OpaquePointer,_ i:Int32)->String {String(cString:sqlite3_column_text(s,i))}
let zh=NLEmbedding.wordEmbedding(for:.simplifiedChinese)
let en=NLEmbedding.wordEmbedding(for:.english)
let lang:NLLanguage=arg.q.range(of:"[一-鿿]",options:.regularExpression) == nil ? .english : .simplifiedChinese
let sentence=NLEmbedding.sentenceEmbedding(for:lang)
let tokenizer=NLTokenizer(unit:.word)
var cache=[String:[Float]]()
func embed(_ t:String)->[Float] {
 var sum=[Float](repeating:0,count:600)
 tokenizer.string=t
 var seen=Set<String>()
 tokenizer.enumerateTokens(in:t.startIndex..<t.endIndex){ r,_ in
  let w=String(t[r]).lowercased()
  if w.count<2 || w.count>42 || !seen.insert(w).inserted {return true}
  let chinese=(w.unicodeScalars.first?.value ?? 0)>255
  let offset=chinese ? 0 : 300
  let v:[Float]
  if let c=cache[w]{v=c}else{
   v=(chinese ? zh : en)?.vector(for:w)?.map(Float.init) ?? []
   if cache.count<75000 {cache[w]=v}
  }
  if v.count==300 {for i in 0..<300 {sum[i+offset]+=v[i]}}
  return true
 }
 let d=sqrt(vDSP.sumOfSquares(sum))
 return d>0 ? vDSP.divide(sum,d) : sum
}
exec("create table if not exists vectors(id integer primary key,v blob)")
let q=embed(arg.q)
var scores=[Int64:Double]()
var indexed=0
let rows=stmt("select d.id,v.v,case when v.v is null then d.body else null end from docs d left join vectors v on d.id=v.id")
let insert=stmt("insert or replace into vectors values(?,?)")
exec("begin")
while sqlite3_step(rows)==SQLITE_ROW {
 let id=sqlite3_column_int64(rows,0)
 let v:[Float]
 if let b=sqlite3_column_blob(rows,1), sqlite3_column_bytes(rows,1)==2400 {
  v=Array(UnsafeBufferPointer(start:b.assumingMemoryBound(to:Float.self),count:600))
 }else{
  v=embed(text(rows,2))
  sqlite3_reset(insert)
  sqlite3_bind_int64(insert,1,id)
  v.withUnsafeBytes { raw in
   sqlite3_bind_blob(insert,2,raw.baseAddress,2400,nil)
   _=sqlite3_step(insert)
   sqlite3_clear_bindings(insert)
  }
 }
 scores[id]=Double(vDSP.dot(q,v))
 indexed+=1
}
sqlite3_finalize(rows);sqlite3_finalize(insert)
exec("commit")
let ids=Array(Set(arg.ids.prefix(18)).union(scores.sorted{$0.value>$1.value}.prefix(16).map{$0.key}))
let body=stmt("select body from docs where id=?")
let target=sentence?.vector(for:arg.q)
var output=[String:Double]()
for id in ids {
 sqlite3_reset(body);sqlite3_bind_int64(body,1,id)
 guard sqlite3_step(body)==SQLITE_ROW else {continue}
 let t=text(body,0)
 var score=scores[id] ?? 0
 if let a=target,let b=sentence?.vector(for:String(t.prefix(126))) {
  let den=sqrt(vDSP.sumOfSquares(a)*vDSP.sumOfSquares(b))
  if den>0 {score=0.5*score+0.5*vDSP.dot(a,b)/den}
 }
 output[String(id)]=score
}
sqlite3_finalize(body)
FileHandle.standardOutput.write(try JSONEncoder().encode(Matches(scores:output,neural:target != nil,indexed:indexed)))
