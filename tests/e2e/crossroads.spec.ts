import { test, expect, type Page } from '@playwright/test'
const url='/crossroads.html'
const actor=(id:string,name:string,role:string,look:number,at:string)=>({
  id,name,role,look,at,want:'保住工作',blind:'怕变成累赘',voice:'不谈感情',knows:'只有'+name+'知道的往事',plan:'去开会',
})
const opening={
  title:'开门的人',date:'2008-09-09',clock:'18:37',weather:'晚课取消，新学期停了实验课。',
  cast:[actor('p','艾莉','临时教师',0,'school'),actor('a','文森特','哥哥',1,'school'),actor('b','温蒂','校长',2,'home')],
  props:[{id:'k1',label:'备用教室钥匙',kind:'keys',owner:'p'}],
  place:'高中东门',shots:[{who:'a',move:'文森特拉开校门，把自己的自行车推进来。',line:'你当一星期代课老师，我就得走人了。',mood:'hurt'}],
  change:'哥哥的工作让给了你。',options:['把钥匙还给他','请他把家里的车也带走'],
}
const reply={
  minutes:7,place:'高中东门',shots:[{who:'a',move:'文森特把车靠在你的车旁。',line:'两辆一起走。',mood:'resolve'}],
  change:'他决定留在这里。',edits:[{id:'a',plan:'明早和妹妹去上课'}],options:['替他开门','回去接母亲'],
}
async function fakeGateway(page:Page,mode:'ok'|'bad'|'offline'='ok') {
  const submitted:string[]=[]
  await page.route('**/__abq/director',async route=>{
    const req=route.request().postDataJSON()
    if(mode==='offline') return route.fulfill({json:{error:'测试环境离线'}})
    if(req.action==='models')return route.fulfill({json:{models:[{id:'tests/mock',label:'Test'}]}})
    if(req.action==='direct') {
      submitted.push(req.messages[1].content)
      const intent=JSON.parse(req.messages[1].content)
      const frame=intent.player?opening:reply
      return route.fulfill({json:{text:mode==='bad'?'{':JSON.stringify(frame),model:'tests/mock'}})
    }
    return route.abort()
  })
  return submitted
}
async function start(page:Page) {
  await page.goto(url)
  await page.getByLabel('你的身份和想法').fill('我是临时教师，想替哥哥保住原来的工作。')
  await page.getByRole('button',{name:'进入故事',exact:true}).click()
}
test('reachable through the original landing without taking over chat or Story',async({page})=>{
  await fakeGateway(page)
  await page.goto('/')
  await page.locator('a.abq-entry').click()
  await expect(page).toHaveURL(/crossroads\.html$/)
  await expect(page.getByRole('heading',{name:'日落之前'})).toBeVisible()
  await page.goBack()
  await expect(page.locator('.cold-open-showcase')).toBeVisible()
})
test('a freely typed action remains verbatim, can be replayed and can branch through another person', async({page})=>{
  test.setTimeout(75000)
  const requests=await fakeGateway(page)
  await start(page)
  await expect(page.getByText('你当一星期代课老师，我就得走人了。')).toBeVisible()
  expect(requests[0]).toContain('想替哥哥保住原来的工作')
  const text='把我的车借给哥哥，今晚一起去看妈妈。'
  await page.getByLabel('下一步行动').fill(text)
  await page.getByRole('button',{name:'执行行动'}).click()
  await expect(page.getByText('两辆一起走。')).toBeVisible()
  expect(requests[1]).toContain(text)
  await page.reload()
  await page.getByRole('button',{name:/继续上次/}).click()
  await expect(page.getByText('两辆一起走。')).toBeVisible()
  await page.getByRole('button',{name:'时间线',exact:true}).click()
  await page.locator('.bd-time-step').first().click()
  await page.locator('.bd-time-resume').click()
  await page.getByRole('button',{name:'人物',exact:true}).click()
  await page.getByRole('button',{name:'改演文森特'}).click()
  await expect(page.getByText('只有文森特知道的往事',{exact:true})).toBeVisible()
  await expect(page.getByText('只有温蒂知道的往事',{exact:true})).toHaveCount(0)
  expect(requests).toHaveLength(2)
  await page.getByRole('button',{name:'时间线',exact:true}).click()
  await expect(page.locator('.bd-time-step')).toHaveCount(3)
})
test('a broken reply preserves the identity and never fabricates a story',async({page})=>{
  test.setTimeout(50000)
  const requests=await fakeGateway(page,'bad')
  await start(page)
  await expect(page.getByRole('button',{name:'重试',exact:true})).toBeVisible()
  await expect(page.getByLabel('你的身份和想法')).toHaveValue(/临时教师/)
  await expect(page.getByLabel('下一步行动')).toHaveCount(0)
  expect(requests).toHaveLength(1)
})
// Three is loaded on demand. Software rasterizers can take longer than the UI to allocate a context.
test('the offline city can be explored and exited from a narrow screen',async({page})=>{
  test.setTimeout(75000)
  const requests=await fakeGateway(page,'offline')
  await page.setViewportSize({width:390,height:730})
  await page.goto(url)
  await expect(page.getByRole('heading',{name:'日落之前'})).toBeVisible()
  await page.getByRole('button',{name:'逛逛街区'}).click()
  await expect(page.locator('.bd-city')).toBeVisible({timeout:20000})
  await expect(page.locator('.bd-city-pin')).toHaveCount(11)
  expect(requests).toHaveLength(0)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('heading',{name:'日落之前'})).toBeVisible()
  expect(await page.evaluate(()=>document.body.scrollWidth<=innerWidth)).toBeTruthy()
})

test('a missing volume in a second window cannot silently discard a new branch when switching lives',async({page,context})=>{
  test.setTimeout(90000)
  await fakeGateway(page)
  await start(page)
  const role=(title:string)=>page.getByRole('button',{name:title,exact:true})
  await role('回封面').click()
  await page.getByLabel('你的身份和想法').fill('我想去探望哥哥。')
  await role('进入故事').click()
  await expect(page.locator('.theatre')).toBeVisible()
  const b=await context.newPage()
  await fakeGateway(b,'offline')
  await b.goto(url)
  await b.getByRole('button',{name:'本机存档'}).click()
  await expect(b.locator('.bd-time-volume')).toHaveCount(2)
  await b.locator('.bd-time-volume').first().getByRole('button',{name:'删除',exact:true}).click()
  await b.getByRole('button',{name:'确认删除',exact:true}).click()
  await expect(b.locator('.bd-time-volume')).toHaveCount(1)
  await b.close()
  await role('人物').click()
  await role('改演文森特').click()
  await expect(page.locator('.safety-copy')).toBeVisible()
  await role('时间线').click()
  await role('全部存档').click()
  await page.locator('.bd-time-volume').last().getByRole('button',{name:'继续',exact:true}).click()
  const keep=page.getByRole('dialog',{name:'先留一份进度'})
  await expect(keep).toBeVisible()
  await keep.getByRole('button',{name:'另存副本并继续'}).click()
  await expect(page.locator('.theatre')).toBeVisible()
  await role('时间线').click()
  await role('全部存档').click()
  await expect(page.locator('.bd-time-volume')).toHaveCount(2)
  await expect(page.locator('.bd-time-volume').filter({hasText:'文森特'})).toHaveCount(1)
})

test('narrow 360x740 screen keeps long dialogue, 570-char city draft and street report legible without overflow',async({page})=>{
  test.setTimeout(90000)
  const tail='最后一句必须完整可见：明早八点零三分前交出收据，十二位住客都能留下。'
  const longOpening={
    ...opening,
    cast:[actor('p','艾莉','临时教师',0,'school'),actor('a','文森特','哥哥',1,'school'),actor('b','温蒂','校长',2,'school')],
    street:[{site:'home',effect:'vigil',note:'棉白杨街门口的走廊灯还亮着，老友遗孀一直没睡，正等着旅馆这边的最后消息。'}],
    shots:[
      {who:'a',move:'文森特把银行收房通知压在柜台玻璃板下。',line:'九点以后这里就不姓我们家姓了，你把那笔钱藏在抽屉最底下的时候，从来没问过我每个月替你垫付贷款有多难。现在银行的人就站在外面，十二间房的租客也在门口看着。',mood:'hurt'},
      {who:'b',move:'温蒂把十二个房号的住客清单推到你手边。',line:'钱能还到期欠款，我就只封办公室；要是到了九点还没见到签字和首付，十二间房的住客今晚就得搬出去。我的宽限权限只有这么多，再拖下去违规签字的是我。',mood:'wary'},
      {who:'a',move:'文森特停在门框边回头看着你。',line:tail,mood:'resolve'},
    ],
  }
  await page.route('**/__abq/director',async route=>{
    const req=route.request().postDataJSON()
    if(req.action==='models')return route.fulfill({json:{models:[{id:'tests/mock',label:'Test'}]}})
    if(req.action==='direct')return route.fulfill({json:{text:JSON.stringify(longOpening),model:'tests/mock'}})
    return route.abort()
  })
  await page.setViewportSize({width:360,height:740})
  await start(page)
  await expect(page.locator('.theatre')).toBeVisible({timeout:20000})
  const expand=page.getByRole('button',{name:'看完整段'})
  if(await expand.isVisible())await expand.click()
  await expect(page.getByText(tail)).toBeVisible()
  const theatreBox=await page.evaluate(()=>{
    const th=document.querySelector('.theatre') as HTMLElement
    th.scrollTop=th.scrollHeight
    const last=[...document.querySelectorAll('.shot')].at(-1)!.getBoundingClientRect()
    const tools=[...document.querySelectorAll('.move-tools button')].map(el=>el.getBoundingClientRect())
    return {
      overflow:th.scrollWidth>th.clientWidth || document.documentElement.scrollWidth>innerWidth,
      lastVisible:last.height>0 && last.right<=innerWidth,
      toolsFit:tools.every(r=>r.left>=0 && r.right<=innerWidth && r.height>=28),
    }
  })
  expect(theatreBox).toEqual({overflow:false,lastVisible:true,toolsFit:true})

  await page.evaluate(()=>{ (document.querySelector('.theatre') as HTMLElement).scrollTop=0 })
  await page.getByRole('button',{name:'街区',exact:true}).click()
  await expect(page.locator('.bd-city')).toBeVisible({timeout:20000})
  await page.locator('.bd-city-pin[data-site="home"]').click()
  await page.locator('.bd-city-compose').click()
  await page.locator('.bd-city-foot textarea').fill('我'.repeat(566)+'最后四字')
  await expect(page.locator('.bd-city-note-hint')).toContainText('已超出')
  await expect(page.locator('.bd-city-go')).toBeDisabled()
  const cityBox=await page.evaluate(()=>{
    const foot=document.querySelector('.bd-city-foot') as HTMLElement
    const report=document.querySelector('.bd-city-report') as HTMLElement
    const go=document.querySelector('.bd-city-go')!.getBoundingClientRect()
    const cancel=document.querySelector('.bd-city-cancel')!.getBoundingClientRect()
    const fr=foot.getBoundingClientRect()
    return {
      footOverflow:foot.scrollWidth>foot.clientWidth,
      reportOverflow:report.scrollWidth>report.clientWidth,
      withinViewport:fr.left>=0 && fr.right<=innerWidth,
      buttonsOk:go.width>=50 && go.height>=36 && cancel.width>=24 && cancel.right<=fr.right,
    }
  })
  expect(cityBox).toEqual({footOverflow:false,reportOverflow:false,withinViewport:true,buttonsOk:true})

  await page.getByRole('button',{name:'全城'}).click()
  await page.setViewportSize({width:360,height:500})
  await expect(page.locator('.bd-city-controls')).toBeHidden()
  await page.setViewportSize({width:360,height:740})
  await page.locator('.bd-city-back').click()
  await page.getByRole('button',{name:'时间线',exact:true}).click()
  await expect(page.locator('.bd-time')).toBeVisible()
  const timeBox=await page.evaluate(()=>{
    const reading=document.querySelector('.bd-time-reading') as HTMLElement
    reading.scrollTop=reading.scrollHeight
    reading.dispatchEvent(new Event('scroll'))
    const last=[...document.querySelectorAll('.bd-time-shot')].at(-1)!.getBoundingClientRect()
    const rr=reading.getBoundingClientRect()
    const more=document.querySelector('.bd-time-more') as HTMLElement
    return {
      overflow:reading.scrollWidth>reading.clientWidth,
      lastVisible:last.bottom<=rr.bottom+2,
      moreHidden:more.hidden,
    }
  })
  expect(timeBox).toEqual({overflow:false,lastVisible:true,moreHidden:true})
})

