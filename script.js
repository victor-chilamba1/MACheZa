
// ==========================================
// MACHEZA - FIREBASE CONFIGURATION
// ==========================================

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
const storage = firebase.storage();


// ==========================================
// DISTRICTS
// ==========================================

const districts = [
  "Chitipa", "Karonga", "Nkhata Bay", "Rumphi",
  "Mzimba", "Likoma", "Kasungu", "Nkhotakota",
  "Ntchisi", "Dowa", "Salima", "Lilongwe",
  "Mchinji", "Dedza", "Ntcheu", "Mangochi",
  "Machinga", "Zomba", "Chiradzulu", "Blantyre",
  "Mwanza", "Thyolo", "Mulanje", "Phalombe",
  "Chikwawa", "Nsanje", "Balaka", "Neno"
];

const districtEl = document.getElementById("district");
const districtFilter = document.getElementById("districtFilter");

districtEl.innerHTML =
  '<option value="">Select District (28)</option>' +
  districts.map(d => `<option value="${d}">${d}</option>`).join("");

districtFilter.innerHTML =
  '<option value="">All districts</option>' +
  districts.map(d => `<option value="${d}">${d}</option>`).join("");


// ==========================================
// USER AND CHAT VARIABLES
// ==========================================

let myName = localStorage.macheza_name || "";
let myPhone = (localStorage.macheza_phone || "").replace(/\s/g, "");
let myDistrict = "";
let myPhotoURL = "";

let currentChatId = "";
let currentOtherPhone = "";

let unsubscribeMessages = null;
let unsubscribePeople = null;
let unsubscribeChats = null;

let allPeople = [];
let allChats = [];


// ==========================================
// GENERAL FUNCTIONS
// ==========================================

function show(id, btn) {
  document.querySelectorAll(".screen").forEach(screen => {
    screen.classList.remove("active");
  });

  const target = document.getElementById(id);

  if (!target) return;

  target.classList.add("active");

  if (btn) {
    document.querySelectorAll("nav button").forEach(button => {
      button.classList.remove("active");
    });

    btn.classList.add("active");
  }

  if (id === "people") loadPeople();
  if (id === "chats") loadChats();
  if (id === "profile") loadProfile();
}

function getInitials(name) {
  if (!name) return "M";

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(word => word.charAt(0).toUpperCase())
    .join("");
}

function setAvatar(element, name, photoURL) {
  if (!element) return;

  element.alt = name ? name + " profile photo" : "Profile photo";

  if (photoURL) {
    element.src = photoURL;
    element.style.display = "block";
  } else {
    element.removeAttribute("src");
    element.style.display = "none";
  }
}

function showToast(message, type = "success") {
  const container = document.getElementById("toastContainer");
  if (!container) return;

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

  document.getElementById("notificationPopup").classList.add("show");
}

function closePopup() {
  document.getElementById("notificationPopup").classList.remove("show");
}


// ==========================================
// PHOTO PREVIEW
// ==========================================

function previewPhoto(event, targetId) {
  const file = event.target.files[0];

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    showToast("Please select an image.", "error");
    event.target.value = "";
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    showToast("Image must be smaller than 5 MB.", "error");
    event.target.value = "";
    return;
  }

  const reader = new FileReader();

  reader.onload = function(e) {
    const target = document.getElementById(targetId);

    if (!target) return;

    if (target.tagName === "IMG") {
      target.src = e.target.result;
      target.style.display = "block";
    } else {
      target.innerHTML = "";

      const image = document.createElement("img");
      image.src = e.target.result;
      image.alt = "Selected profile photo";
      image.className = "avatar-preview";

      target.appendChild(image);
      target.classList.remove("initials");
    }
  };

  reader.readAsDataURL(file);
}


// ==========================================
// FIREBASE PHOTO UPLOAD
// ==========================================

async function uploadProfilePhoto(file, phone) {
  if (!file) {
    throw new Error("Please select a profile photo.");
  }

  if (!file.type.startsWith("image/")) {
    throw new Error("Please select a valid image.");
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Your photo must be smaller than 5 MB.");
  }

  const extension = file.name.split(".").pop().toLowerCase();

  const safeExtension = extension.replace(/[^a-z0-9]/g, "") || "jpg";

  const photoPath =
    "profilePhotos/" +
    encodeURIComponent(phone) +
    "/" +
    Date.now() +
    "." +
    safeExtension;

  const photoRef = storage.ref().child(photoPath);

  const uploadResult = await photoRef.put(file, {
    contentType: file.type
  });

  return await uploadResult.ref.getDownloadURL();
}


// ==========================================
// REGISTRATION
// ==========================================

async function signup() {
  const name = document.getElementById("name").value.trim();

  const phone = document.getElementById("phone")
    .value.trim().replace(/\s/g, "");

  const district = districtEl.value;

  const photoInput = document.getElementById("signupPhotoInput");
  const signupButton = document.getElementById("signupButton");

  const photoFile = photoInput.files[0];

  if (!name || !phone || !district) {
    showToast("Complete all registration fields.", "error");
    return;
  }

  if (!phone.startsWith("+265")) {
    showToast("Use a Malawi number starting with +265.", "error");
    return;
  }

  if (phone.length < 10 || phone.length > 13) {
    showToast("Check your phone number.", "error");
    return;
  }

  if (!photoFile) {
    showToast("Your profile photo is required.", "error");
    return;
  }

  if (photoFile.size > 5 * 1024 * 1024) {
    showToast("Your photo must be smaller than 5 MB.", "error");
    return;
  }

  signupButton.disabled = true;
  signupButton.textContent = "Creating account...";

  try {
    const userRef = db.collection("users").doc(phone);

    const existingUser = await userRef.get();

    if (existingUser.exists) {
      throw new Error("This phone number is already registered.");
    }

    showToast("Uploading your profile photo...");

    const photoURL = await uploadProfilePhoto(photoFile, phone);

    await userRef.set({
      name: name,
      phone: phone,
      district: district,
      photoURL: photoURL,
      bio: "",
      online: true,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      lastSeen: firebase.firestore.FieldValue.serverTimestamp()
    });

    myName = name;
    myPhone = phone;
    myDistrict = district;
    myPhotoURL = photoURL;

    localStorage.macheza_name = name;
    localStorage.macheza_phone = phone;

    updateProfileScreen();

    showToast("Account created successfully.");

    show("chats");

    loadChats();

  } catch (error) {
    console.error("Registration error:", error);
    showToast(error.message || "Registration failed.", "error");

  } finally {
    signupButton.disabled = false;
    signupButton.innerHTML =
      'Create account <span class="material-symbols-rounded">arrow_forward</span>';
  }
}


// ==========================================
// PROFILE
// ==========================================

function updateProfileScreen() {
  const profileName = document.getElementById("profileName");
  const profileInfo = document.getElementById("profileInfo");
  const profileImg = document.getElementById("profileImg");

  profileName.textContent = myName || "Your name";

  profileInfo.textContent =
    myPhone + " • " + myDistrict + ", Malawi";

  setAvatar(profileImg, myName, myPhotoURL);
}

async function loadProfile() {
  if (!myPhone) return;

  try {
    const doc = await db.collection("users").doc(myPhone).get();

    if (!doc.exists) return;

    const user = doc.data();

    myName = user.name || myName;
    myDistrict = user.district || "";
    myPhotoURL = user.photoURL || "";

    updateProfileScreen();

    document.getElementById("bio").value = user.bio || "";
    document.getElementById("bioText").textContent = user.bio || "";

  } catch (error) {
    console.error("Profile loading error:", error);
  }
}

async function changeProfilePhoto(event) {
  const file = event.target.files[0];

  if (!file) return;

  if (!myPhone) {
    showToast("Please register first.", "error");
    return;
  }

  if (!file.type.startsWith("image/") ||
      file.size > 5 * 1024 * 1024) {
    showToast("Choose an image smaller than 5 MB.", "error");
    event.target.value = "";
    return;
  }

  try {
    showToast("Uploading new profile photo...");

    const photoURL = await uploadProfilePhoto(file, myPhone);

    await db.collection("users").doc(myPhone).update({
      photoURL: photoURL
    });

    myPhotoURL = photoURL;

    updateProfileScreen();

    showToast("Profile photo updated.");

  } catch (error) {
    console.error(error);
    showToast("Could not update your photo.", "error");
  }

  event.target.value = "";
}

async function saveBio() {
  if (!myPhone) return;

  const bio = document.getElementById("bio").value.trim();

  if (bio.length > 160) {
    showToast("Your bio must be 160 characters or fewer.", "error");
    return;
  }

  try {
    await db.collection("users").doc(myPhone).update({
      bio: bio
    });

    document.getElementById("bioText").textContent = bio;

    showToast("Bio saved.");

  } catch (error) {
    console.error(error);
    showToast("Could not save your bio.", "error");
  }
}


// ==========================================
// PEOPLE
// ==========================================

function loadPeople() {
  if (!myPhone) return;

  const list = document.getElementById("peopleList");

  if (unsubscribePeople) {
    unsubscribePeople();
  }

  list.innerHTML = `
    <div class="empty-state">
      <p>Loading people...</p>
    </div>
  `;

  unsubscribePeople = db.collection("users").onSnapshot(
    snapshot => {
      allPeople = [];

      snapshot.forEach(doc => {
        const user = doc.data();

        if (user.phone === myPhone) return;

        allPeople.push(user);
      });

      filterPeople();

    },
    error => {
      console.error("People error:", error);
      showToast("Could not load people.", "error");
    }
  );
}

function filterPeople() {
  const search =
    document.getElementById("peopleSearch").value.trim().toLowerCase();

  const district =
    document.getElementById("districtFilter").value;

  const filtered = allPeople.filter(user => {
    const matchesSearch =
      (user.name || "").toLowerCase().includes(search) ||
      (user.district || "").toLowerCase().includes(search);

    const matchesDistrict =
      !district || user.district === district;

    return matchesSearch && matchesDistrict;
  });

  renderPeople(filtered);
}

function renderPeople(people) {
  const list = document.getElementById("peopleList");
  const count = document.getElementById("peopleCount");

  list.innerHTML = "";
  count.textContent = people.length + " people";

  if (people.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <span class="material-symbols-rounded">person_search</span>
        <h3>No people found</h3>
        <p>Try another name or district.</p>
      </div>
    `;
    return;
  }

  people.forEach(user => {
    const row = document.createElement("div");
    row.className = "person-row";

    const avatar = document.createElement("div");
    avatar.className = "avatar initials";
    avatar.textContent = getInitials(user.name);

    if (user.photoURL) {
      const image = document.createElement("img");
      image.className = "avatar";
      image.src = user.photoURL;
      image.alt = "Profile photo";
      avatar.replaceWith(image);
    }

    const info = document.createElement("div");
    info.className = "person-info";

    const name = document.createElement("strong");
    name.textContent = user.name || "MaCheZa user";

    const details = document.createElement("small");
    details.textContent =
      (user.online ? "Online" : "Offline") +
      " • " + (user.district || "Malawi");

    info.appendChild(name);
    info.appendChild(details);

    const button = document.createElement("button");
    button.className = "small-btn";
    button.textContent = "CheZa";

    button.addEventListener("click", () => {
      openPrivateChat(
        user.name,
        user.district,
        user.phone,
        user.photoURL
      );
    });

    row.appendChild(user.photoURL ? avatar.previousSibling || avatar : avatar);
    row.appendChild(info);
    row.appendChild(button);

    // Use the actual uploaded photo when available.
    if (user.photoURL) {
      row.replaceChild(
        row.querySelector("img") || createPhoto(user.photoURL, user.name),
        row.firstChild
      );
    }

    list.appendChild(row);
  });
}

function createPhoto(url, name) {
  const image = document.createElement("img");
  image.className = "avatar";
  image.src = url;
  image.alt = name ? name + " profile photo" : "Profile photo";
  return image;
}


// ==========================================
// CHAT ID
// ==========================================

function chatIdFor(otherPhone) {
  return [myPhone, otherPhone].sort().join("_");
}


// ==========================================
// OPEN PRIVATE CHAT
// ==========================================

async function openPrivateChat(name, district, otherPhone, photoURL) {
  if (!myPhone) {
    showToast("Register before starting a chat.", "error");
    return;
  }

  if (!otherPhone || otherPhone === myPhone) return;

  currentOtherPhone = otherPhone;
  currentChatId = chatIdFor(otherPhone);

  document.getElementById("roomName").textContent = name || "MaCheZa user";

  document.getElementById("roomStatus").textContent =
    (district || "Malawi") + " • Malawi";

  setAvatar(
    document.getElementById("roomAvatar"),
    name,
    photoURL
  );

  show("room");

  listenMessages(otherPhone);
}


// ==========================================
// CHAT LIST
// ==========================================

function loadChats() {
  if (!myPhone) return;

  const list = document.getElementById("chatList");

  if (unsubscribeChats) {
    unsubscribeChats();
  }

  unsubscribeChats = db.collection("chats")
    .where("participants", "array-contains", myPhone)
    .onSnapshot(
      snapshot => {
        allChats = [];

        snapshot.forEach(doc => {
          allChats.push({
            id: doc.id,
            ...doc.data()
          });
        });

        allChats.sort((a, b) => {
          const timeA = a.updatedAt ? a.updatedAt.toMillis() : 0;
          const timeB = b.updatedAt ? b.updatedAt.toMillis() : 0;

          return timeB - timeA;
        });

        filterChats();
      },
      error => {
        console.error("Chat list error:", error);
        showToast("Could not load conversations.", "error");
      }
    );
}

function filterChats() {
  const search =
    document.getElementById("chatSearch").value.trim().toLowerCase();

  const filtered = allChats.filter(chat => {
    const otherPhone =
      chat.participants.find(phone => phone !== myPhone);

    const otherName =
      chat.participantNames &&
      chat.participantNames[otherPhone]
        ? chat.participantNames[otherPhone]
        : otherPhone;

    return (otherName || "").toLowerCase().includes(search);
  });

  renderChats(filtered);
}

async function renderChats(chats) {
  const list = document.getElementById("chatList");

  list.innerHTML = "";

  if (chats.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <span class="material-symbols-rounded">forum</span>
        <h3>No conversations yet</h3>
        <p>Find someone in People and start chatting.</p>
        <button class="text-btn" onclick="show('people')">Find people</button>
      </div>
    `;
    return;
  }

  for (const chat of chats) {
    const otherPhone =
      chat.participants.find(phone => phone !== myPhone);

    if (!otherPhone) continue;

    const row = document.createElement("div");
    row.className = "chat-row";

    const info = document.createElement("div");
    info.className = "person-info";

    const name = document.createElement("strong");
    const details = document.createElement("small");

    const savedName =
      chat.participantNames &&
      chat.participantNames[otherPhone];

    name.textContent = savedName || otherPhone;
    details.textContent = chat.lastMessage || "Start chatting";

    info.appendChild(name);
    info.appendChild(details);

    const avatar = document.createElement("div");
    avatar.className = "avatar initials";
    avatar.textContent = getInitials(savedName || otherPhone);

    try {
      const userDoc = await db.collection("users").doc(otherPhone).get();

      if (userDoc.exists && userDoc.data().photoURL) {
        const image = createPhoto(
          userDoc.data().photoURL,
          userDoc.data().name
        );

        avatar.replaceWith(image);
      }
    } catch (error) {
      console.error("Could not load chat photo:", error);
    }

    row.appendChild(avatar.isConnected ? avatar : row.querySelector("img") || avatar);
    row.appendChild(info);

    row.addEventListener("click", async () => {
      let user = {};

      try {
        const doc = await db.collection("users").doc(otherPhone).get();

        if (doc.exists) user = doc.data();

      } catch (error) {
        console.error(error);
      }

      openPrivateChat(
        user.name || savedName || otherPhone,
        user.district || "",
        otherPhone,
        user.photoURL || ""
      );
    });

    list.appendChild(row);
  }
}


// ==========================================
// LISTEN TO MESSAGES
// ==========================================

function listenMessages(otherPhone) {
  if (unsubscribeMessages) {
    unsubscribeMessages();
  }

  const messagesBox = document.getElementById("messages");

  messagesBox.innerHTML = "";

  const ref = db.collection("chats")
    .doc(currentChatId)
    .collection("messages")
    .orderBy("createdAt", "asc");

  unsubscribeMessages = ref.onSnapshot(
    snapshot => {
      messagesBox.innerHTML = "";

      if (snapshot.empty) {
        const empty = document.createElement("div");
        empty.className = "empty-state";
        empty.innerHTML = "<p>Start your conversation.</p>";
        messagesBox.appendChild(empty);
      }

      snapshot.forEach(doc => {
        const message = doc.data();
        const mine = message.from === myPhone;

        if (!mine && message.status !== "seen") {
          doc.ref.update({
            status: "seen"
          }).catch(error => console.error(error));
        }

        const bubble = document.createElement("div");

        bubble.className = "bubble " + (mine ? "me" : "them");

        const messageText = document.createElement("div");
        messageText.textContent = message.text || "";

        bubble.appendChild(messageText);

        const meta = document.createElement("span");
        meta.className = "message-meta";

        let s