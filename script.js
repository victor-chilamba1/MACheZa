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
districtEl.innerHTML = '<option value="">Select District (28)</option>' + districts.map(d => `<option>${d}</option>`).join('');

let myName = localStorage.macheza_name || "";
let myPhone = localStorage.macheza_phone || "";

function show(id, btn) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  if (btn) {
    document.querySelectorAll('nav button').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
  }
}

async function signup() {
  const name = document.getElementById('name').value.trim();
  const phone = document.getElementById('phone').value.trim();
  const district = districtEl.value;
  if (!phone.startsWith('+265')) return alert('Malawi only: number must start +265');
  if (!name || !district) return alert('Enter name and district');

  myName = name; myPhone = phone;
  localStorage.macheza_name = name;
  localStorage.macheza_phone = phone;

  await db.collection('users').doc(phone.replace(/\s/g,'')).set({
    name, phone, district, online: true,
    createdAt: firebase.firestore.FieldValue.serverTimestamp()
  });

  document.getElementById('profileName').innerHTML = name + ' <span class="verified">✓</span>';
  document.getElementById('profileInfo').innerText = phone + ' • ' + district + ', Malawi';
  show('chats');
  alert('Welcome to MaCheZa, ' + name + ' 🇲🇼');
}

function openChat(name, district, online) {
  show('room');
  document.getElementById('roomName').innerHTML = name + (online ? ' 🇲🇼' : '');
  document.getElementById('roomStatus').innerHTML = district +
    (online ? ' • <span class="flagWave">🇲🇼</span> typing...' : ' • offline');
  listenMessages();
}

let listening = false;
function listenMessages() {
  if (listening) return;
  listening = true;
  db.collection('messages').orderBy('createdAt').onSnapshot(snapshot => {
    const box = document.getElementById('messages');
    box.innerHTML = '';
    snapshot.forEach(doc => {
      const m = doc.data();
      const mine = m.phone === myPhone;
      box.innerHTML += `<div class="bubble ${mine ? 'me' : 'them'}">
        ${mine ? '' : '<b>' + m.name + ' 🇲🇼</b><br>'}${m.text}
        <span>${mine ? '<i class="tick red">✓✓</i> sent' : ''}</span></div>`;
    });
    window.scrollTo(0, document.body.scrollHeight);
  });
}

async function sendMsg() {
  const input = document.getElementById('msg');
  if (!input.value.trim()) return;
  if (!myName) return alert('Signup first');
  const text = input.value.trim();
  input.value = '';
  await db.collection('messages').add({
    name: myName, phone: myPhone, text,
    createdAt: firebase.firestore.FieldValue.serverTimestamp()
  });
}

let recorder, chunks = [];
async function recordVN() {
  if (recorder && recorder.state === 'recording') { recorder.stop(); return; }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    recorder = new MediaRecorder(stream); chunks = [];
    recorder.ondataavailable = e => chunks.push(e.data);
    recorder.onstop = () => alert('VN recorded. Uploading VN is next step.');
    recorder.start(); alert('Recording VN... tap mic again to stop');
  } catch(e) { alert('Allow microphone to record VN'); }
}

function loadImg(event, id) { document.getElementById(id).src = URL.createObjectURL(event.target.files[0]); }
function saveBio() { document.getElementById('bioText').innerText = document.getElementById('bio').value; }
function toggleDark(on) { document.body.classList.toggle('dark', on); localStorage.macheza_dark = on; }
function setNav(pos) { document.body.classList.toggle('navTop', pos === 'top'); localStorage.macheza_nav = pos; }

if (localStorage.macheza_dark === 'true') document.body.classList.add('dark');
if (localStorage.macheza_nav === 'top') document.body.classList.add('navTop');