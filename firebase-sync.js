import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {getAuth,GoogleAuthProvider,signInWithPopup,onAuthStateChanged,signOut} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {getFirestore,doc,getDoc,setDoc,onSnapshot} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
const config={apiKey:'AIzaSyAFPUbbwWPqde2gRZ6py9Idt7WkSie_ZcM',authDomain:'savewise-a2a68.firebaseapp.com',projectId:'savewise-a2a68',messagingSenderId:'531875283391',appId:'1:531875283391:web:efc69c2c1d16144213610a'};
const KEY='savewise_monthly_main_v1',app=initializeApp(config),auth=getAuth(app),db=getFirestore(app);
const $=id=>document.getElementById(id),status=t=>$('cloudStatus').textContent=t;
let ready=false,user=null,unsub=null,timer=null,lastCloud='';
const valid=s=>s&&Array.isArray(s.incomes)&&Array.isArray(s.bills)&&Array.isArray(s.payments)&&Array.isArray(s.sections);
const local=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch{return null}};
const canonical=s=>JSON.stringify(s);
function controls(logged){$('cloudLogin').hidden=logged;$('cloudImport').hidden=!logged;$('cloudLogout').hidden=!logged;}
$('cloudLogin').onclick=async()=>{try{await signInWithPopup(auth,new GoogleAuthProvider())}catch(e){status('Sign-in failed: '+e.message)}};
$('cloudLogout').onclick=()=>signOut(auth);
$('cloudImport').onclick=async()=>{if(!ready||!user)return;const data=local();if(!valid(data)){status('No valid local records');return}if(!confirm('Replace YOUR cloud records with the records currently on this device? Back up your data first.'))return;try{await setDoc(doc(db,'users',user.uid,'data','savewise'),{state:data,updatedAt:new Date().toISOString()});status('Local records uploaded')}catch(e){status('Upload failed: '+e.message)}};
window.addEventListener('savewise:changed',e=>{if(!ready||!user||e.detail.key!==KEY)return;clearTimeout(timer);timer=setTimeout(async()=>{const state=local();if(!valid(state))return;const text=canonical(state);if(text===lastCloud)return;try{await setDoc(doc(db,'users',user.uid,'data','savewise'),{state,updatedAt:new Date().toISOString()});lastCloud=text;status('Saved to cloud')}catch(err){status('Cloud save failed: '+err.message)}},900)});
onAuthStateChanged(auth,async u=>{ready=false;clearTimeout(timer);if(unsub){unsub();unsub=null}user=u;controls(!!u);if(!u){status('Signed out. Local records remain on this device.');return}
 status('Connecting to cloud...');const ref=doc(db,'users',u.uid,'data','savewise');try{const snap=await getDoc(ref);if(!snap.exists()){status('Cloud empty. Local records not uploaded. Use Upload local records.');ready=true;return}
 const state=snap.data().state;if(!valid(state))throw Error('Cloud record format invalid');lastCloud=canonical(state);const current=local();if(canonical(current)!==lastCloud){if(current&&valid(current)&&current.incomes.length+current.bills.length+current.payments.length>0&&!sessionStorage.getItem('savewise_cloud_loaded')){if(!confirm('Cloud records found. Load them on this device? Current local records will be replaced. Cancel to keep local data and decide later.')){status('Cloud records not loaded; sync paused to protect local data.');return}}
 sessionStorage.setItem('savewise_cloud_loaded','1');localStorage.setItem(KEY,lastCloud);location.reload();return}
 ready=true;status('Cloud connected');unsub=onSnapshot(ref,s=>{if(!s.exists()||!ready)return;const next=s.data().state;if(!valid(next))return;const text=canonical(next);if(text===lastCloud)return;lastCloud=text;if(text!==canonical(local())){localStorage.setItem(KEY,text);status('Cloud updated. Refresh to see changes.');}});
 }catch(e){status('Cloud unavailable: '+e.message)}});
