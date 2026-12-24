const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
test('project and batch controls are available alongside the album theme selector',()=>{
 const html=fs.readFileSync('index.html','utf8');
 for(const id of ['themePickerBtn','themePickerDlg','projectBar','reselectBtn','clearProjectBtn','restartProjectBtn','batchBar','batchSelectModeBtn','batchSelectAllBtn','batchDeselectBtn','batchCount','batchDeleteBtn','batchFavBtn','lbSelect','lbDelete']) assert.match(html,new RegExp('id="'+id+'"'),id);
 for(const theme of ['linen','polaroid','walnut','darkroom']) assert.match(html,new RegExp('data-theme-option="'+theme+'"'),theme);
});
