import {$} from './main.js';
import {musicPicker} from './music-picker.js';
import {preferences,write} from './storage.js';
const prefs = preferences();
musicPicker($('#music-picker'),{selected:prefs.music,onSelect:music=>{prefs.music=music;write('kaisha-settings',prefs);}});
