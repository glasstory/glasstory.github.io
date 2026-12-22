// Glasstory orders backend - saves every website order into the "Glasstory Orders" sheet
var SHEET_ID = 'YOUR-SHEET-ID';
var PIN = 'SET-YOUR-PIN';   // the live copy in Apps Script has the real PIN; never commit it here
var OWNER_EMAIL = 'glasstory.blr@gmail.com';
var HEAD = ['Received','Order ID','Type','Status','Name','Phone','Occasion','Event date','Need by','Cards','Designs','QR','Total (Rs)','Advance (Rs)','Check code','WhatsApp message','Details (JSON)'];
var IHEAD = ['Order ID','Line','Design','Qty','QR','Finish','Mix / reference','Customer notes','Line total (Rs)'];
function ss_(){ return SpreadsheetApp.openById(SHEET_ID); }
function sheet_(){ var s=ss_(); var sh=s.getSheetByName('Orders')||s.insertSheet('Orders'); if(sh.getLastRow()===0){sh.appendRow(HEAD);sh.setFrozenRows(1);sh.getRange(1,1,1,HEAD.length).setFontWeight('bold').setBackground('#0e7c80').setFontColor('#ffffff');} return sh; }
function items_(){ var s=ss_(); var sh=s.getSheetByName('Cards')||s.insertSheet('Cards'); if(sh.getLastRow()===0){sh.appendRow(IHEAD);sh.setFrozenRows(1);sh.getRange(1,1,1,IHEAD.length).setFontWeight('bold').setBackground('#0e7c80').setFontColor('#ffffff');} return sh; }
function json_(o){ return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function doPost(e){
  var o=JSON.parse(e.postData.contents); var sh=sheet_();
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
  sh.getRange(sh.getLastRow(),1,1,HEAD.length).setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP);
  if(it.length){ var ish=items_(); it.forEach(function(x,k){ ish.appendRow([o.id,k+1,"'"+x.design,x.qty,x.qr||'none',x.finish||'',x.design==='REF'?'Own reference screenshot':((x.mix||[]).length?'Mix with '+x.mix.join(', ')+(x.parts?' '+JSON.stringify(x.parts):''):''),[x.style,x.lang,x.colours?'Colours: '+x.colours:'',x.changes?'Do differently: '+x.changes:'',x.notes].filter(String).join(' | '),'']); }); }
  try{
    var subject=type==='printed-glass'?'New printed glass quote request - '+(c.name||''):'New order '+o.id+' - '+(c.name||'')+' - Rs '+Math.round(o.total||0)+' - code '+(o.check||'');
    MailApp.sendEmail(OWNER_EMAIL,subject,(o.text||JSON.stringify(o.request||o,null,2))+'\n\nThis copy came straight from the website. If the WhatsApp message shows a different total or check code, it was edited.');
  }catch(err){}
  return json_({ok:true});
}
function doGet(e){
  if(!e.parameter||String(e.parameter.pin)!==PIN) return json_({ok:false});
  var sh=sheet_(); var n=sh.getLastRow()-1; if(n<1) return json_({ok:true,rows:[]});
  var v=sh.getRange(2,1,n,HEAD.length).getValues();
  return json_({ok:true,rows:v.map(function(r){ var d={}; try{d=JSON.parse(r[16]);}catch(err){}
    return {received:r[0],id:r[1],type:r[2],status:r[3]||'New',name:r[4],phone:String(r[5]),needby:r[8] instanceof Date?Utilities.formatDate(r[8],'Asia/Kolkata','yyyy-MM-dd'):r[8],total:r[12],advance:r[13],details:d}; })});
}
function setup(){ sheet_(); items_(); var s=ss_(); s.rename('Glasstory Orders'); var d=s.getSheetByName('Sheet1'); if(d&&s.getSheets().length>1) s.deleteSheet(d); }
