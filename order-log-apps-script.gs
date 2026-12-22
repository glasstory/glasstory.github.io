// Glasstory orders backend - saves every website order into the "Glasstory Orders" sheet
var SHEET_ID = 'YOUR-SHEET-ID';
var PIN = 'SET-YOUR-PIN';
var OWNER_EMAIL = 'glasstory.blr@gmail.com';
var HEAD = ['Received','Order ID','Type','Status','Name','Phone','Occasion','Event date','Need by','Cards','Designs','QR','Total (Rs)','Advance (Rs)','Check code','WhatsApp message','Details (JSON)'];
var IHEAD = ['Order ID','Line','Design','Qty','QR','Finish','Mix / reference','Customer notes','Line total (Rs)'];
function ss_(){ return SpreadsheetApp.openById(SHEET_ID); }
function sheet_(){ var s=ss_(); var sh=s.getSheetByName('Orders')||s.insertSheet('Orders'); if(sh.getLastRow()===0){sh.appendRow(HEAD);sh.setFrozenRows(1);sh.getRange(1,1,1,HEAD.length).setFontWeight('bold').setBackground('#0e7c80').setFontColor('#ffffff');} return sh; }
function items_(){ var s=ss_(); var sh=s.getSheetByName('Cards')||s.insertSheet('Cards'); if(sh.getLastRow()===0){sh.appendRow(IHEAD);sh.setFrozenRows(1);sh.getRange(1,1,1,IHEAD.length).setFontWeight('bold').setBackground('#0e7c80').setFontColor('#ffffff');} return sh; }
function json_(o){ return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function doPost(e){
  var o=JSON.parse(e.postData.contents);
  if(o.action&&o.action.indexOf('proof')===0) return json_(proofPost_(o));
  var sh=sheet_();
  if(o.action==='status'){
    if(String(o.pin)!==PIN) return json_({ok:false});
    var ids=sh.getRange(2,2,Math.max(sh.getLastRow()-1,1),1).getValues();
    for(var i=0;i<ids.length;i++){ if(ids[i][0]===o.id){ sh.getRange(i+2,4).setValue(o.status); break; } }
    return json_({ok:true});
  }
  var c=o.customer||o.request||{}; var type=o.type||'keepsake'; var it=o.items||[];
  var cards=0, des=[], qr={};
  it.forEach(function(x){ cards+=Number(x.qty||0); des.push(x.design+((x.mix||[]).length?' (mix '+x.mix.join('+')+')':'')+' x'+x.qty); qr[x.qr||'none']=(qr[x.qr||'none']||0)+Number(x.qty||0); });
  var qrs=Object.keys(qr).map(function(k){return k+' x'+qr[k];}).join(', ');
  sh.appendRow([new Date(),o.id,type,'New',c.name||'',"'"+(c.phone||''),c.occasion||'',c.event||'',c.needby||'',cards||'',des.join(' | '),qrs,o.total||'',o.advance||'',o.check||'',o.text||'',JSON.stringify(o)]);
  if(it.length){ var ish=items_(); it.forEach(function(x,k){ ish.appendRow([o.id,k+1,x.design,x.qty,x.qr||'none',x.finish||'',x.design==='REF'?'Own reference screenshot':((x.mix||[]).length?'Mix with '+x.mix.join(', ')+(x.parts?' '+JSON.stringify(x.parts):''):''),[x.style,x.lang,x.colours?'Colours: '+x.colours:'',x.changes?'Do differently: '+x.changes:'',x.notes].filter(String).join(' | '),'']); }); }
  try{
    var subject=type==='printed-glass'?'New printed glass quote request - '+(c.name||''):'New order '+o.id+' - '+(c.name||'')+' - Rs '+Math.round(o.total||0)+' - code '+(o.check||'');
    MailApp.sendEmail(OWNER_EMAIL,subject,(o.text||JSON.stringify(o.request||o,null,2))+'\n\nThis copy came straight from the website. If the WhatsApp message shows a different total or check code, it was edited.');
  }catch(err){}
  return json_({ok:true});
}
function doGet(e){
  var p=e.parameter||{};
  if(p.proof){ var m=metaRow_(p.proof,false); if(!m||String(p.t)!==m.token) return json_({ok:false,err:'link'}); var st=state_(p.proof); if(!st) return json_({ok:false,err:'order'}); delete st.token; delete st.phone; return json_(st); }
  if(p.proofsFor){ if(String(p.pin)!==PIN) return json_({ok:false}); var s=state_(p.proofsFor); if(!s) return json_({ok:false,err:'order'}); if(!s.token){ s.token=metaRow_(p.proofsFor,true).token; } return json_(s); }
  if(String(p.pin)!==PIN) return json_({ok:false});
  var sh=sheet_(); var n=sh.getLastRow()-1; if(n<1) return json_({ok:true,rows:[]});
  var v=sh.getRange(2,1,n,HEAD.length).getValues();
  return json_({ok:true,rows:v.map(function(r){ var d={}; try{d=JSON.parse(r[16]);}catch(err){}
    return {received:r[0],id:r[1],type:r[2],status:r[3]||'New',name:r[4],phone:String(r[5]),needby:r[8] instanceof Date?Utilities.formatDate(r[8],'Asia/Kolkata','yyyy-MM-dd'):r[8],total:r[12],advance:r[13],details:d}; })});
}
function setup(){ sheet_(); items_(); proofs_(); meta_(); folder_('_setup').setTrashed(true); var s=ss_(); s.rename('Glasstory Orders'); var d=s.getSheetByName('Sheet1'); if(d&&s.getSheets().length>1) s.deleteSheet(d); }

// ---------- proofs ----------
var PHEAD=['Order ID','Card','For','Version','Kind','Link','Status','Changes used','Extra (Rs)','Customer note','Updated','File ID'];
var MHEAD=['Order ID','Token','Signed by','Signed at'];
var FREE_CHANGES=3, CHANGE_FEE=100;
function tab_(name,head){ var s=ss_(); var sh=s.getSheetByName(name)||s.insertSheet(name); if(sh.getLastRow()===0){sh.appendRow(head);sh.setFrozenRows(1);sh.getRange(1,1,1,head.length).setFontWeight('bold').setBackground('#0e7c80').setFontColor('#ffffff');} return sh; }
function proofs_(){ return tab_('Proofs',PHEAD); }
function meta_(){ return tab_('ProofMeta',MHEAD); }
function vals_(sh){ var n=sh.getLastRow()-1; return n<1?[]:sh.getRange(2,1,n,sh.getLastColumn()).getValues(); }
function metaRow_(id,create){ var sh=meta_(), v=vals_(sh); for(var i=0;i<v.length;i++) if(v[i][0]===id) return {row:i+2,token:String(v[i][1]),by:v[i][2],at:v[i][3]};
  if(!create) return null; var t=Utilities.getUuid().replace(/-/g,'').slice(0,8); sh.appendRow([id,t,'','']); return {row:sh.getLastRow(),token:t,by:'',at:''}; }
function order_(id){ var sh=sheet_(), v=vals_(sh); for(var i=0;i<v.length;i++) if(v[i][1]===id){ var d={}; try{d=JSON.parse(v[i][16]);}catch(e){} return {row:i+2,name:v[i][4],phone:String(v[i][5]),status:v[i][3],total:Number(v[i][12])||0,advance:Number(v[i][13])||0,details:d}; } return null; }
function state_(id){
  var o=order_(id); if(!o) return null; var m=metaRow_(id,false);
  var items=(o.details.items||[]), ordered=0; items.forEach(function(x){ordered+=Number(x.qty||0);});
  var v=vals_(proofs_()), cards={};
  v.forEach(function(r,i){ if(r[0]!==id) return; var c=Number(r[1]); cards[c]=cards[c]||{card:c,history:[]};
    cards[c].history.push({version:Number(r[3]),who:r[2],kind:r[4],link:r[5],status:r[6],used:Number(r[7])||0,extra:Number(r[8])||0,note:r[9],updated:r[10]}); });
  var list=Object.keys(cards).map(function(k){ var c=cards[k]; c.history.sort(function(a,b){return a.version-b.version;}); var L=c.history[c.history.length-1];
    c.who=L.who; c.kind=L.kind; c.link=L.link; c.status=L.status; c.version=L.version; c.note=L.note; c.used=0; c.history.forEach(function(h){ if(h.used>c.used) c.used=h.used; }); c.extra=Math.max(0,c.used-FREE_CHANGES)*CHANGE_FEE; return c; }).sort(function(a,b){return a.card-b.card;});
  var extra=list.reduce(function(s,c){return s+c.extra;},0);
  return {ok:true,id:id,name:o.name,phone:o.phone,status:o.status,ordered:ordered,items:items,cards:list,total:o.total,advance:o.advance,extra:extra,balance:o.total-o.advance+extra,
    free:FREE_CHANGES,fee:CHANGE_FEE,signed:!!(m&&m.by),signedBy:m?m.by:'',signedAt:m&&m.at?Utilities.formatDate(new Date(m.at),'Asia/Kolkata','d MMM yyyy, h:mm a'):'',token:m?m.token:''};
}
function folder_(id){ var it=DriveApp.getFoldersByName('Glasstory Proofs'), root=it.hasNext()?it.next():DriveApp.createFolder('Glasstory Proofs');
  var s=root.getFoldersByName(id); return s.hasNext()?s.next():root.createFolder(id); }
function setStatus_(id,st){ var o=order_(id); if(o) sheet_().getRange(o.row,4).setValue(st); }
function mail_(sub,body){ try{ MailApp.sendEmail(OWNER_EMAIL,sub,body); }catch(e){} }
function proofPost_(o){
  var lock=LockService.getScriptLock(); lock.waitLock(20000);
  try{
    if(o.action==='proofUpload'){
      if(String(o.pin)!==PIN) return {ok:false,err:'pin'};
      if(!order_(o.id)) return {ok:false,err:'order'};
      var m=metaRow_(o.id,true); if(m.by) return {ok:false,err:'signed'};
      var link=o.link||'', fid='';
      if(o.kind!=='video'){ var b=o.data.split(','), blob=Utilities.newBlob(Utilities.base64Decode(b[1]),'image/jpeg','card-'+o.card+'-'+Date.now()+'.jpg');
        var f=folder_(o.id).createFile(blob); f.setSharing(DriveApp.Access.ANYONE_WITH_LINK,DriveApp.Permission.VIEW); fid=f.getId(); link='https://drive.google.com/thumbnail?id='+fid+'&sz=w1800'; }
      var st=state_(o.id), prev=null; st.cards.forEach(function(c){ if(c.card===Number(o.card)) prev=c; });
      proofs_().appendRow([o.id,Number(o.card),o.who||(prev?prev.who:''),prev?prev.version+1:1,o.kind||'image',link,'Waiting for customer',prev?prev.used:0,prev?prev.extra:0,'',new Date(),fid]);
      var cur=order_(o.id); if(['New','Advance paid','Content in'].indexOf(cur.status)>=0) setStatus_(o.id,'Proofs sent');
      return state_(o.id);
    }
    var m2=metaRow_(o.id,false); if(!m2||String(o.t)!==m2.token) return {ok:false,err:'link'};
    if(m2.by) return {ok:false,err:'signed'};
    if(o.action==='proofFeedback'){
      var sh=proofs_(), v=vals_(sh), row=-1, ver=0;
      v.forEach(function(r,i){ if(r[0]===o.id&&Number(r[1])===Number(o.card)&&Number(r[3])>ver){ver=Number(r[3]);row=i;} });
      if(row<0) return {ok:false,err:'card'};
      var r=v[row];
      if(o.decision==='change'){ if(r[6]==='Change requested') return {ok:false,err:'already'}; var used=(Number(r[7])||0)+1;
        sh.getRange(row+2,7,1,5).setValues([['Change requested',used,Math.max(0,used-FREE_CHANGES)*CHANGE_FEE,String(o.note||'').slice(0,1500),new Date()]]);
        mail_('Change requested - '+o.id+' card '+o.card,'Order '+o.id+', card '+o.card+(r[2]?' ('+r[2]+')':'')+', version '+r[3]+'\nChange '+used+(used>FREE_CHANGES?' (charged Rs '+CHANGE_FEE+')':' (free)')+'\n\n'+(o.note||''));
      } else { sh.getRange(row+2,7,1,1).setValue('Approved'); sh.getRange(row+2,10,1,2).setValues([[String(o.note||'').slice(0,1500),new Date()]]); }
      var s2=state_(o.id); if(s2.cards.length>=s2.ordered&&s2.cards.every(function(c){return c.status==='Approved';})) mail_('All cards approved - '+o.id,'All '+s2.cards.length+' cards are approved. Waiting for the customer to sign off for printing.');
      return s2;
    }
    if(o.action==='proofSign'){
      var s3=state_(o.id); if(s3.cards.length<s3.ordered||!s3.cards.every(function(c){return c.status==='Approved';})||!String(o.name||'').trim()) return {ok:false,err:'notready'};
      meta_().getRange(m2.row,3,1,2).setValues([[String(o.name).trim().slice(0,80),new Date()]]); setStatus_(o.id,'Approved');
      var s4=state_(o.id); mail_('SIGNED OFF for printing - '+o.id,'Order '+o.id+' signed off by '+s4.signedBy+' on '+s4.signedAt+'.\nExtra change charges: Rs '+s4.extra+'\nBalance due: Rs '+s4.balance);
      return s4;
    }
    return {ok:false,err:'action'};
  } finally { lock.releaseLock(); }
}
