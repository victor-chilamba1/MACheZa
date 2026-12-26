const firebaseConfig = {
  apiKey: "AIzaSyBG5GyZ5Z7ZFz-Hhti4sJZZ3HpuG1LGXq8",
  authDomain: "macheza-9c6e2.firebaseapp.com",
  projectId: "macheza-9c6e2",
  storageBucket: "macheza-9c6e2.firebasestorage.app",
  messagingSenderId: "596596065321",
  appId: "1:596596065321:web:c25888b3f332c2f94b0838"
};
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

const districts = ["Chitipa","Karonga","Nkhata Bay","Rumphi","Mzimba","Likoma","Kasungu","Nkhotakota","Ntchisi","Dowa","Salima","Lilongwe","Mchinji","Dedza","Ntcheu","Mangochi","Machinga","Zomba","Chiradzulu","Blantyre","Mwanza","Thyolo","Mulanje","Phalombe","Chikwawa","Nsanje","Balaka","Neno"];
const districtEl = document.getElementById('district');
districtEl.innerHTML = '<option value="">Select District (28)</option>' + districts.map(d=>`<option>${d}</option>`).join('');

let myName = localStorage.macheza_name || "";
let myPhone = (localStorage.macheza_phone || "").replace(/\s/g,'');
let currentChatId = "";
let unsubscribe = null;

function show(id, btn){
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  if(btn){
    document.querySelectorAll('nav button').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
  }
  if(id === 'people') loadPeople();
}

async function signup(){
  const name = document.getElementById('name').value.trim();
  const phone = document.getElementById('phone').value.trim().replace(/\s/g,'');
  const district = districtEl.value;
  if(!phone.startsWith('+265')) return alert('Malawi only: +265');
  if(!name || !district) return alert('Enter name and district');
  myName = name; myPhone = phone;
  localStorage.macheza_name = name;
  localStorage.macheza_phone = phone;
  await db.collection('users').doc(phone).set({
    name, phone, district, online:true,
    lastSeen: firebase.firestore.FieldValue.serverTimestamp()
  }, {merge:true});
  document.getElementById('profileName').innerHTML = name + ' <span class="verified">✓</span>';
  document.getElementById('profileInfo').innerText = phone + ' • ' + district + ', Malawi';
  show('people');
  alert('Welcome ' + name + ' 🇲🇼 Go to People and tap someone to chat');
}

function loadPeople(){
  const list = document.getElementById('peopleList');
  db.collection('users').onSnapshot(snap=>{
    list.innerHTML = '';
    let count = 0;
    snap.forEach(doc=>{
      const u = doc.data();
      if(u.phone === myPhone) return;
      count++;
      list.innerHTML += `
      <div class="chat" onclick="openPrivateChat('${u.name}','${u.district}','${u.phone}')">
        <img src="https://i.pravatar.cc/150?u=${u.phone}">
        <div class="grow"><b>${u.name} ${u.online ? '🇲🇼' : ''}</b><br>
        <small>${u.district} • ${u.online ? 'online' : 'offline'}</small></div>
        <button class="btn smallBtn">CheZa</button>
      </div>`;
    });
    if(count === 0) list.innerHTML = '<p class="sub">No other people yet. Send your link to a friend to signup.</p>';
  });
}

function chatIdFor(otherPhone){
  return [myPhone, otherPhone].sort().join('_');
}

function openPrivateChat(name, district, otherPhone){
  if(!myPhone) return alert('Signup first');
  currentChatId = chatIdFor(otherPhone);
  show('room');
  document.getElementById('roomName').innerHTML = name + ' 🇲🇼';
  document.getElementById('roomStatus').innerHTML = district + ' • <span class="flagWave">🇲🇼</span> online';
  listenMessages(otherPhone);
}

function openChat(name, district, online){
  alert('Go to People and tap a real person to start a private chat');
  show('people');
}

function listenMessages(otherPhone){
  if(unsubscribe) unsubscribe();
  const ref = db.collection('chats').doc(currentChatId).collection('messages').orderBy('createdAt');
  unsubscribe = ref.onSnapshot(snap=>{
    const box = document.getElementById('messages');
    box.innerHTML = '';
    snap.forEach(doc=>{
      const m = doc.data();
      const mine = m.from === myPhone;
      // Mark their messages as seen when I open chat
      if(!mine && m.status !== 'seen'){
        doc.ref.update({status:'seen'});
      }
      let tick = '';
      if(mine){
        if(m.status === 'seen') tick = '<i class="tick black">✓</i> seen';
        else if(m.status === 'received') tick = '<i class="tick black">✓✓</i> received';
        else tick = '<i class="tick red">✓✓</i> sent';
      }
      box.innerHTML += `<div class="bubble ${mine?'me':'them'}">${m.text}<span>${tick}</span></div>`;
    });
    window.scrollTo(0, document.body.scrollHeight);
  });
}

async function sendMsg(){
  const input = document.getElementById('msg');
  if(!input.value.trim() || !currentChatId) return;
  const text = input.value.trim();
  input.value = '';
  await db.collection('chats').doc(currentChatId).collection('messages').add({
    text, from: myPhone, name: myName, status:'sent',
    createdAt: firebase.firestore.FieldValue.serverTimestamp()
  });
}

let recorder, chunks=[];
async function recordVN(){
  if(recorder && recorder.state==='recording'){ recorder.stop(); return; }
  try{
    const stream = await navigator.mediaDevices.getUserMedia({audio:true});
    recorder = new MediaRecorder(stream); chunks=[];
    recorder.ondataavailable = e=>chunks.push(e.data);
    recorder.onstop = ()=>alert('VN recorded. Real VN upload is next feature.');
    recorder.start(); alert('Recording... tap mic again to stop');
  }catch(e){ alert('Allow microphone'); }
}

function loadImg(e,id){ document.getElementById(id).src = URL.createObjectURL(e.target.files[0]); }
function saveBio(){ document.getElementById('bioText').innerText = document.getElementById('bio').value; }
function toggleDark(on){ document.body.classList.toggle('dark',on); localStorage.macheza_dark=on; }
function setNav(pos){ document.body.classList.toggle('navTop',pos==='top'); localStorage.macheza_nav=pos; }
if(localStorage.macheza_dark==='true') document.body.classList.add('dark');
if(localStorage.macheza_nav==='top') document.body.classList.add('navTop');
function showToast(message, type = "success") {
  const container = document.getElementById("toastContainer");

  const toast = document.createElement("div");
  toast.className = "toast " + type;
  toast.textContent = message;

  container.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 3500);
}

function showPopup(title, message) {
  document.getElementById("popupTitle").textContent = title;
  document.getElementById("popupMessage").textContent = message;

  const popup = document.getElementById("notificationPopup");
  popup.classList.add("show");

  clearTimeout(window.popupTimer);

  window.popupTimer = setTimeout(() => {
    closePopup();
  }, 5000);
}

function closePopup() {
  document.getElementById("notificationPopup")
    .classList.remove("show");
}