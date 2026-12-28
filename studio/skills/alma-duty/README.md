# 派单操作表

先试「运行 alma-duty 的离线演练，再按我的任务列分工，不要发送」。demo.py 在临时库中走完开单、模拟接收、回稿、独立复核和归档。可用随附 Python 加参数 `-IB demo.py`。test_duty.py 提供 25 个隔离回归用例。

真实任务由主持在本机调用 duty.py，每次向标准输入传一行 JSON。例如只登记一个直办项：

```json
{"op":"open","key":"sample-ui-1","goal":"检查窄屏标题","jobs":{"layout":{"role":"direct","accept":"320 像素下标题完整且按钮可达"}}}
```

保存输出中的 task、version 与每次派单的 ticket。重用 key 会返回原单。不要把原始提示词或秘密放进 key。get 可读当前单，card 输出验收表，locate 通过 key 或 pane 找回原单。每次写入都要传最新 version。直办结束用 direct，附 job 和 proof。全部通过再 archive。

协作时用 research、chinese、build、design、verify，after 数组只引用之前列出的子项。verify 要注明原作者 authors。plan 只选人，reserve 占单前还要传 approvedBrief、originalChecked、channel。checks 按 routes.json 角色编号提供实际模型、渠道、可用性、授权、剩余额度、计费类型、证明以及五分钟内的 Unix 秒时间戳。不得将演练值用于真实任务。无渠道时只做计划，不把配置文件当作已登录证明。

程序从本机军团名册读取 callsign、agent 和 model 或 modelId。可将 routes.json 复制为用户数据目录中的 hud-duty-routes.json，保持角色编号和职责不变，按实际配置更新呼号与模型，保留渠道与名册要求。不要在文件内放密钥。没有匹配的服务就不占单。正式群聊仅在主持及原群记录已核实后启用。桌面接力仅限可确认后台空闲的渠道。工作树检查需要 Git。

sent 表示入列，received 需要回执和真实署名，unknown 冻结重发，absent 必须有未执行证明。result 不直接替代复核。独立验收需附反例和 pass；失败后 fix 交回作者。revise 冻结被改口影响的任务。指定预算时用同一单位的 limit、unit 和 usage，计入在途 cap。到达上限后暂停。程序仅维护本地订单，真实消息需通过获准的独立渠道发出。

订单默认保存在当前用户目录 .local/share/alma-duty/orders.sqlite，内置客户端优先使用社区版隔离目录。请勿对外分享。更多请求字段参见 test_duty.py。
