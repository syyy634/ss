import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { 
    getFirestore, collection, addDoc, getDocs, getDoc, updateDoc, deleteDoc, doc, query, orderBy, serverTimestamp 
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAaZUeAsn1psA0e2GDPnwP1LIQIwMLNaM4",
  authDomain: "lsyy-2874f.firebaseapp.com",
  projectId: "lsyy-2874f",
  storageBucket: "lsyy-2874f.firebasestorage.app",
  messagingSenderId: "287432119742",
  appId: "1:287432119742:web:d3ec13e141de47f9ea95ef"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// DOM Elements
const pages = document.querySelectorAll('.page');
const navLinks = document.querySelectorAll('.nav-link, .logo');
const clubTabs = document.querySelectorAll('.club-tab');
const clubName = document.getElementById('club-name');
const clubDesc = document.getElementById('club-desc');
const postsContainer = document.getElementById('posts-container');
const boardListView = document.getElementById('board-list-view');
const boardFormView = document.getElementById('board-form-view');
const boardDetailView = document.getElementById('board-detail-view');
const postForm = document.getElementById('post-form');
const writeBtn = document.getElementById('write-btn');
const cancelBtn = document.getElementById('cancel-btn');
const backBtn = document.getElementById('back-btn');
const editBtn = document.getElementById('edit-btn');
const deleteBtn = document.getElementById('delete-btn');
const commentForm = document.getElementById('comment-form');
const commentsContainer = document.getElementById('comments-container');

let currentPostId = null;

const clubData = {
    'MAS': 'MAS는 학교에서 배우는 것 뿐만 아니라 더 나아가 사회에 도움이 될 수 있는 로봇을 직접 만들어 각종 대회에 출전해 학생들끼리 서로 협업을 하며 자신의 전공지식과 역량을 같이 키워나가는 로봇자동화공학부 전공동아리입니다.',
    'MCA': 'MCA는 모바일 및 임베디드 시트템 로봇 제어를 연구하며, 창의적인 소프트웨어 솔루션을 개발하는 동아리입니다.',
    'MoAS': 'MoAS는 자율 주행 및 이동 로봇 시스템의 알고리즘을 연구하고 실제 환경에서의 구동을 목표로 합니다.',
    'SMART': 'SMART는 스마트 팩토리 및 산업용 로봇의 자동화 공정을 설계하고 구현하는 기술 중심 동아리입니다.',
    'UR': 'UR은 유니버설 로봇(협동 로봇)을 활용한 인간과 로봇의 상호작용 및 작업 효율화 연구를 진행합니다.',
    'ROBOT': '지능형로봇 동아리는 인공지능 기술을 로봇에 접목시켜 스스로 판단하고 행동하는 로봇을 개발합니다.'
};

// --- Page Navigation ---
function switchPage(pageId) {
    pages.forEach(p => p.classList.remove('active'));
    const target = document.getElementById(pageId) || document.getElementById('home');
    target.classList.add('active');
    
    if (pageId === 'board') {
        showView('list');
        loadPosts();
    }
    window.scrollTo(0, 0);
}

navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        const pid = link.getAttribute('data-page');
        switchPage(pid);
    });
});

// --- Club Tab Switcher ---
clubTabs.forEach(tab => {
    tab.addEventListener('click', () => {
        clubTabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        const key = tab.getAttribute('data-club');
        clubName.innerText = key === 'ROBOT' ? '지능형로봇' : key;
        clubDesc.innerText = clubData[key];
    });
});

// --- Board View Toggle ---
function showView(view) {
    boardListView.classList.add('hidden');
    boardFormView.classList.add('hidden');
    boardDetailView.classList.add('hidden');
    if (view === 'list') boardListView.classList.remove('hidden');
    else if (view === 'form') boardFormView.classList.remove('hidden');
    else if (view === 'detail') boardDetailView.classList.remove('hidden');
}

// --- Firebase Operations ---

async function loadPosts() {
    postsContainer.innerHTML = '<tr><td colspan="3" style="text-align:center;">불러오는 중...</td></tr>';
    try {
        const q = query(collection(db, "posts"), orderBy("createdAt", "desc"));
        const snap = await getDocs(q);
        postsContainer.innerHTML = '';
        if (snap.empty) {
            postsContainer.innerHTML = '<tr><td colspan="3" style="text-align:center;">게시글이 없습니다.</td></tr>';
            return;
        }
        snap.forEach(doc => {
            const d = doc.data();
            const date = d.createdAt ? d.createdAt.toDate().toLocaleDateString() : '-';
            const tr = document.createElement('tr');
            tr.innerHTML = `<td>${d.title}</td><td>${d.author}</td><td>${date}</td>`;
            tr.onclick = () => showDetail(doc.id);
            postsContainer.appendChild(tr);
        });
    } catch (e) {
        console.error(e);
        postsContainer.innerHTML = '<tr><td colspan="3" style="text-align:center; color:red;">로드 실패</td></tr>';
    }
}

async function showDetail(id) {
    currentPostId = id;
    showView('detail');
    try {
        const docSnap = await getDoc(doc(db, "posts", id));
        if (docSnap.exists()) {
            const d = docSnap.data();
            document.getElementById('detail-title').innerText = d.title;
            document.getElementById('detail-author').innerText = d.author;
            document.getElementById('detail-date').innerText = d.createdAt ? d.createdAt.toDate().toLocaleString() : '-';
            document.getElementById('detail-body').innerText = d.content;
            loadComments(id);
        }
    } catch (e) { console.error(e); }
}

postForm.onsubmit = async (e) => {
    e.preventDefault();
    const id = document.getElementById('post-id').value;
    const data = {
        title: document.getElementById('title').value,
        author: document.getElementById('author').value,
        content: document.getElementById('content').value,
        updatedAt: serverTimestamp()
    };
    try {
        if (id) await updateDoc(doc(db, "posts", id), data);
        else await addDoc(collection(db, "posts"), { ...data, createdAt: serverTimestamp() });
        showView('list');
        loadPosts();
    } catch (e) { alert("오류 발생"); }
};

deleteBtn.onclick = async () => {
    if (confirm("삭제할까요?")) {
        await deleteDoc(doc(db, "posts", currentPostId));
        showView('list');
        loadPosts();
    }
};

async function loadComments(pid) {
    const q = query(collection(db, "posts", pid, "comments"), orderBy("createdAt", "asc"));
    const snap = await getDocs(q);
    commentsContainer.innerHTML = '';
    snap.forEach(d => {
        const data = d.data();
        const div = document.createElement('div');
        div.style.padding = '10px';
        div.style.background = '#f9f9f9';
        div.style.marginBottom = '5px';
        div.innerHTML = `<small><b>${data.author}</b> (${data.createdAt ? data.createdAt.toDate().toLocaleTimeString() : '-'})</small><div>${data.text}</div>`;
        commentsContainer.appendChild(div);
    });
}

commentForm.onsubmit = async (e) => {
    e.preventDefault();
    await addDoc(collection(db, "posts", currentPostId, "comments"), {
        author: document.getElementById('comment-author').value,
        text: document.getElementById('comment-text').value,
        createdAt: serverTimestamp()
    });
    commentForm.reset();
    loadComments(currentPostId);
};

writeBtn.onclick = () => {
    document.getElementById('form-title').innerText = "게시글 작성";
    document.getElementById('post-id').value = "";
    postForm.reset();
    showView('form');
};

cancelBtn.onclick = () => showView('list');
backBtn.onclick = () => showView('list');
editBtn.onclick = async () => {
    const docSnap = await getDoc(doc(db, "posts", currentPostId));
    const d = docSnap.data();
    document.getElementById('form-title').innerText = "게시글 수정";
    document.getElementById('post-id').value = currentPostId;
    document.getElementById('title').value = d.title;
    document.getElementById('author').value = d.author;
    document.getElementById('content').value = d.content;
    showView('form');
};

// Start at home
switchPage('home');
