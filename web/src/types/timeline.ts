export type TimelineSurface = 'ngobrol' | 'studio';
export type StudioProjectKind = 'web_app'|'react_pwa'|'game_2d'|'android_kotlin'|'landing_page'|'dashboard'|'backend_api'|'code_revision';
export type TimelineStepStatus = 'running'|'done'|'warning'|'error';
export type TimelineIcon = 'search'|'file'|'code'|'wrench'|'check'|'terminal'|'image'|'video';
export type TimelineEvent =
 | { id:string; type:'thought'; text:string; timestamp:number }
 | { id:string; type:'action'; icon:TimelineIcon; label:string; detail?:string; status:TimelineStepStatus; timestamp:number }
 | { id:string; type:'files'; files:Array<{path:string;action:'created'|'updated';lang:string}>; timestamp:number }
 | { id:string; type:'done'; label:'Selesai'|'Selesai dengan catatan'; durationMs:number; timestamp:number };
export interface TimelineState { runId:string; surface:TimelineSurface; projectKind?:StudioProjectKind; summaryText:string; isExpanded:boolean; isComplete:boolean; events:TimelineEvent[]; }
