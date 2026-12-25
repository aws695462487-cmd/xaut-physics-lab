import {db,save} from './core.js'
// Keep text outside the rotating video element. Hidden native tracks still receive
// cuechange events at media time, even on rate changes and after a seek.
const captions=typeof __ORIGINAL_SUBTITLES__==='undefined'?{}:__ORIGINAL_SUBTITLES__
const players=new WeakMap()
export function syncCaptions(video,id,remake){
 let apply=players.get(video)
 const lines=remake?null:captions[id]
 if(!apply&&!lines?.length)return
 if(!apply){
  const track=video.addTextTrack('subtitles','中文','zh-CN')
  track.mode='hidden'
  const label=document.createElement('div'),text=document.createElement('span')
  label.className='spokenLine'
  label.append(text)
  const button=document.createElement('button')
  button.type='button'
  button.className='subtitleSwitch'
  video.parentElement.append(label,button)
  let active=false
  function refresh(){
   const visible=active&&db.config.originalSubtitles!==false
   const cue=visible&&video.readyState>=1&&track.activeCues?.[0]
   label.hidden=!cue
   text.textContent=cue?cue.text:''
   button.hidden=!active
   button.setAttribute('aria-pressed',String(visible))
   button.textContent=visible?'字幕 开':'字幕 关'
   button.title=visible?'关闭中文字幕':'显示中文字幕'
  }
  button.onclick=e=>{
   e.stopPropagation()
   db.config.originalSubtitles=db.config.originalSubtitles===false
   save()
   refresh()
  }
  track.oncuechange=refresh
  for(const event of ['loadeddata','seeked','emptied','play','ended'])video.addEventListener(event,refresh)
  apply=rows=>{
   active=!!rows?.length
   while(track.cues.length)track.removeCue(track.cues[0])
   if(active)for(const [start,end,line] of rows)track.addCue(new VTTCue(start,end,line))
   refresh()
  }
  players.set(video,apply)
 }
 apply(lines)
}
