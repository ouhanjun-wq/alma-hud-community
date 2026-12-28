import {it, expect} from 'vitest'
import {hudCompletion} from './hud-completion'
import {prepareChatCompletion} from './go-completions-bridge'
const req={stream:false,hudConference:1}
it('ordinary requests retain original defaults',()=>{
    for(const b of [{},{hudConference:1},{stream:false},{...req,stream:true}])expect(hudCompletion(b)).toBeUndefined()
})
it('the meeting bridge enforces the local ceiling and does not retry silently',()=>{
    for(const [value,expected] of [[Number.MAX_SAFE_INTEGER,12288],[0,512],[-5,512],[null,8192],[6144,6144]])expect(hudCompletion({...req,hudOutputLimit:value})).toMatchObject({maxOutputTokens:expected,maxRetries:0})
})
it('cancel reaches the generation signal',()=>{
    const a=new AbortController()
    const v=hudCompletion(req,a.signal)
    a.abort()
    expect(v?.abortSignal?.aborted).toBe(true)
})
it('Go delegates only the marked call to the same bounded handler',async()=>{
    const v=await prepareChatCompletion(req,{} as any)
    expect(v).toEqual({kind:'node',reason:'hud-output-limit'})
})


it('only the native Flash organizer uses the short-turn preset',()=>{
    const flash={...req,model:'deepseek:deepseek-flash'}
    expect(hudCompletion(flash)?.providerOptions?.deepseek.thinking.type).toBe('disabled')
    expect(hudCompletion({...flash,hudFunction:'analyze'})?.providerOptions?.deepseek.reasoningEffort).toBe('low')
    expect(hudCompletion({...flash,hudConference:0})).toBeUndefined()
    expect(hudCompletion({...req,model:'other:deepseek-flash'})?.providerOptions).toBeUndefined()
})
