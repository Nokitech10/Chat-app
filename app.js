// Simple in-browser data store using localStorage
const STORAGE_KEYS = {
  USERS: "nschats_users",
  CONVERSATIONS: "nschats_conversations",
  THEME: "nschats_theme",
  CURRENT_USER_ID: "nschats_current_user_id",
  ACTIVE_CONVERSATION_ID: "nschats_active_conversation_id",
};

let resetTargetUserId = null;
let activeModalEl = null;

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function saveJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function generateId(prefix) {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

// Initial data helpers
function ensureInitialData() {
  let users = loadJSON(STORAGE_KEYS.USERS, null);
  if (!Array.isArray(users) || users.length === 0) {
    users = [
      {
        id: generateId("user"),
        displayName: "Admin",
        username: "admin",
        password: "admin123",
        isAdmin: true,
        avatar: "",
        status: "Managing N.S Chats",
      },
      {
        id: generateId("user"),
        displayName: "Guest 1",
        username: "guest1",
        password: "guest1",
        isAdmin: false,
        avatar: "",
        status: "Available",
      },
      {
        id: generateId("user"),
        displayName: "Guest 2",
        username: "guest2",
        password: "guest2",
        isAdmin: false,
        avatar: "",
        status: "Available",
      },
    ];
    saveJSON(STORAGE_KEYS.USERS, users);
  }

  let conversations = loadJSON(STORAGE_KEYS.CONVERSATIONS, null);
  if (!conversations) {
    conversations = {};
    saveJSON(STORAGE_KEYS.CONVERSATIONS, conversations);
  }

  const theme = loadJSON(STORAGE_KEYS.THEME, null);
  if (!theme) {
    saveJSON(STORAGE_KEYS.THEME, {
      color: "#171c28",
      imageUrl: "",
    });
  }
}

// Screen management
const screens = {
  splash: document.getElementById("splash-screen"),
  admin: document.getElementById("admin-screen"),
  chat: document.getElementById("chat-screen"),
};

function showScreen(name) {
  Object.values(screens).forEach((el) => el.classList.remove("visible"));
  const screenEl = screens[name];
  if (screenEl) {
    screenEl.classList.add("visible");
  }
}

function setMessageComposerEnabled(enabled, placeholderText) {
  const input = document.getElementById("message-input");
  const sendBtn = document.querySelector("#message-form button[type='submit']");
  if (!input || !sendBtn) return;
  input.disabled = !enabled;
  sendBtn.disabled = !enabled;
  if (typeof placeholderText === "string") {
    input.placeholder = placeholderText;
  }
}

function openModal(modalEl, { initialFocusSelector } = {}) {
  if (!modalEl) return;
  modalEl.classList.remove("hidden");
  activeModalEl = modalEl;

  const focusEl = initialFocusSelector
    ? modalEl.querySelector(initialFocusSelector)
    : modalEl.querySelector("input, button, textarea, select, [tabindex]:not([tabindex='-1'])");
  if (focusEl && typeof focusEl.focus === "function") {
    setTimeout(() => focusEl.focus(), 0);
  }
}

function closeModal(modalEl) {
  if (!modalEl) return;
  modalEl.classList.add("hidden");
  if (activeModalEl === modalEl) {
    activeModalEl = null;
  }
}

function trapFocusInModal(modalEl, e) {
  if (!modalEl || e.key !== "Tab") return;
  const focusables = Array.from(
    modalEl.querySelectorAll(
      "a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex='-1'])"
    )
  ).filter((el) => el.offsetParent !== null);

  if (focusables.length === 0) return;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  const active = document.activeElement;

  if (e.shiftKey && active === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && active === last) {
    e.preventDefault();
    first.focus();
  }
}

// Theme handling
function applyThemeToDom() {
  const theme = loadJSON(STORAGE_KEYS.THEME, { color: "#171c28", imageUrl: "" });
  const splashBg = document.getElementById("splash-background");
  const chatBg = document.getElementById("chat-background");

  splashBg.style.backgroundColor = theme.color;
  chatBg.style.backgroundColor = theme.color;

  if (theme.imageUrl) {
    splashBg.style.backgroundImage = `url("${theme.imageUrl}")`;
    chatBg.style.backgroundImage = `url("${theme.imageUrl}")`;
  } else {
    splashBg.style.backgroundImage = "none";
    chatBg.style.backgroundImage = "none";
  }

  const colorInput = document.getElementById("bg-color-input");
  const imageInput = document.getElementById("bg-image-input");
  if (colorInput) colorInput.value = theme.color;
  if (imageInput) imageInput.value = theme.imageUrl;
}

// User management
function getUsers() {
  return loadJSON(STORAGE_KEYS.USERS, []);
}

function saveUsers(users) {
  saveJSON(STORAGE_KEYS.USERS, users);
}

function getUserById(id) {
  return getUsers().find((u) => u.id === id) || null;
}

function getUserAvatarInitial(user) {
  if (!user || !user.displayName) return "";
  return user.displayName.trim().charAt(0).toUpperCase();
}

function updateCurrentUserHeader() {
  const currentUser = getCurrentUser();
  const labelEl = document.getElementById("current-user-label");
  const profileBtn = document.getElementById("open-profile-btn");
  const initialSpan = document.getElementById("profile-avatar-initial");
  if (!labelEl || !profileBtn || !initialSpan) return;

  if (!currentUser) {
    labelEl.textContent = "";
    profileBtn.style.backgroundImage = "none";
    profileBtn.classList.remove("has-image");
    initialSpan.textContent = "";
    return;
  }

  const statusText = currentUser.status ? ` · ${currentUser.status}` : "";
  labelEl.textContent = `${currentUser.displayName}${statusText}`;
  const initial = getUserAvatarInitial(currentUser);

  if (currentUser.avatar) {
    profileBtn.style.backgroundImage = `url("${currentUser.avatar}")`;
    profileBtn.classList.add("has-image");
    initialSpan.textContent = "";
  } else {
    profileBtn.style.backgroundImage = "none";
    profileBtn.classList.remove("has-image");
    initialSpan.textContent = initial;
  }
}

function renderLoginUserSelect() {
  // No-op now that login is via username field.
}

function renderAdminUserList() {
  const list = document.getElementById("user-list");
  const users = getUsers();
  list.innerHTML = "";
  users.forEach((user) => {
    const li = document.createElement("li");
    const labelSpan = document.createElement("span");
    labelSpan.textContent = `${user.displayName} (${user.username})`;
    li.appendChild(labelSpan);
    if (user.isAdmin) {
      const badge = document.createElement("span");
      badge.textContent = "admin";
      badge.className = "badge";
      li.appendChild(badge);
    } else {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ghost-button";
      btn.textContent = "Reset password";
      btn.addEventListener("click", () => openResetPasswordModal(user));
      li.appendChild(btn);
    }
    list.appendChild(li);
  });
}

function getAdminUser() {
  return getUsers().find((u) => u.isAdmin) || null;
}

function openResetPasswordModal(user) {
  resetTargetUserId = user.id;
  const modal = document.getElementById("reset-password-modal");
  const label = document.getElementById("reset-user-label");
  const passwordInput = document.getElementById("reset-user-password");
  const errorEl = document.getElementById("reset-password-error");
  label.textContent = `Set a new password for ${user.displayName} (${user.username}).`;
  passwordInput.value = "";
  errorEl.textContent = "";
  openModal(modal, { initialFocusSelector: "#reset-user-password" });
}

function closeResetPasswordModal() {
  const modal = document.getElementById("reset-password-modal");
  const passwordInput = document.getElementById("reset-user-password");
  const errorEl = document.getElementById("reset-password-error");
  passwordInput.value = "";
  errorEl.textContent = "";
  closeModal(modal);
  resetTargetUserId = null;
}

// Conversations
function getConversations() {
  return loadJSON(STORAGE_KEYS.CONVERSATIONS, {});
}

function saveConversations(map) {
  saveJSON(STORAGE_KEYS.CONVERSATIONS, map);
}

function getCurrentUser() {
  const id = localStorage.getItem(STORAGE_KEYS.CURRENT_USER_ID);
  if (!id) return null;
  return getUsers().find((u) => u.id === id) || null;
}

function setCurrentUser(userId) {
  if (userId) {
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER_ID, userId);
  } else {
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER_ID);
  }
}

function getActiveConversation() {
  const id = localStorage.getItem(STORAGE_KEYS.ACTIVE_CONVERSATION_ID);
  if (!id) return null;
  const map = getConversations();
  return map[id] || null;
}

function setActiveConversation(conversationId) {
  if (conversationId) {
    localStorage.setItem(STORAGE_KEYS.ACTIVE_CONVERSATION_ID, conversationId);
  } else {
    localStorage.removeItem(STORAGE_KEYS.ACTIVE_CONVERSATION_ID);
  }
}

function ensureDirectConversation(userIdA, userIdB) {
  const map = getConversations();
  const existing = Object.values(map).find(
    (conv) =>
      !conv.isGroup &&
      conv.participants.length === 2 &&
      conv.participants.includes(userIdA) &&
      conv.participants.includes(userIdB)
  );
  if (existing) return existing;

  const id = generateId("conv");
  const users = getUsers();
  const userA = users.find((u) => u.id === userIdA);
  const userB = users.find((u) => u.id === userIdB);
  const name = `${userA?.displayName || "User"} & ${
    userB?.displayName || "User"
  }`;
  const newConv = {
    id,
    name,
    isGroup: false,
    participants: [userIdA, userIdB],
    messages: [],
  };
  map[id] = newConv;
  saveConversations(map);
  return newConv;
}

function createGroupConversation(name, memberIds, avatarDataUrl) {
  const id = generateId("conv");
  const conv = {
    id,
    name,
    isGroup: true,
    participants: memberIds,
    messages: [],
    avatar: avatarDataUrl || "",
  };
  const map = getConversations();
  map[id] = conv;
  saveConversations(map);
  return conv;
}

function renderConversationStrip() {
  const strip = document.getElementById("conversation-strip");
  const listEl = document.getElementById("conversation-list");
  const currentUser = getCurrentUser();
  if (!currentUser) {
    strip.innerHTML = "";
    if (listEl) listEl.innerHTML = "";
    return;
  }

  const users = getUsers();
  const convMap = getConversations();

  const conversations = Object.values(convMap).filter(
    (c) =>
      c.participants.includes(currentUser.id) &&
      !(Array.isArray(c.hiddenFor) && c.hiddenFor.includes(currentUser.id))
  );

  conversations.sort((a, b) => {
    const lastA = a.messages[a.messages.length - 1];
    const lastB = b.messages[b.messages.length - 1];
    return (lastB?.timestamp || 0) - (lastA?.timestamp || 0);
  });

  strip.innerHTML = "";
  if (listEl) {
    listEl.innerHTML = "";
  }
  const activeId = localStorage.getItem(STORAGE_KEYS.ACTIVE_CONVERSATION_ID);

  function openConversation(convId) {
    setActiveConversation(convId);
    const current = getCurrentUser();
    if (current) {
      markConversationAsRead(convId, current.id);
    }
    renderConversationStrip();
    renderActiveConversation();

    if (window.innerWidth <= 640) {
      const chatScreen = document.getElementById("chat-screen");
      if (chatScreen) {
        chatScreen.classList.add("chat-show-chat-only");
      }
    }
  }

  function createConversationItem(conv, displayUser, labelText) {
    const item = document.createElement("div");
    item.className =
      "conversation-item" + (conv.id === activeId ? " active" : "");

    const avatarBtn = document.createElement("button");
    avatarBtn.type = "button";
    avatarBtn.className = "conversation-avatar";

    const avatarSource = displayUser?.avatar || conv.avatar || "";
    if (avatarSource) {
      avatarBtn.style.backgroundImage = `url("${avatarSource}")`;
      avatarBtn.classList.add("has-image");
      avatarBtn.textContent = "";
    } else {
      avatarBtn.textContent =
        getUserAvatarInitial(displayUser) ||
        (labelText ? labelText.trim().charAt(0).toUpperCase() : "?");
    }

    avatarBtn.addEventListener("click", () => {
      openConversation(conv.id);
    });

    const nameEl = document.createElement("span");
    nameEl.className = "conversation-name";
    nameEl.textContent = truncateText(labelText, 14);

    const previewEl = document.createElement("div");
    previewEl.className = "conversation-preview";
    const lastRead =
      (conv.readState && conv.readState[currentUser.id]) || 0;
    const unreadCount = Array.isArray(conv.messages)
      ? conv.messages.filter(
          (m) => m.from !== currentUser.id && (m.timestamp || 0) > lastRead
        ).length
      : 0;
    if (unreadCount > 0) {
      previewEl.textContent =
        unreadCount === 1 ? "1 unread" : `${unreadCount} unread`;
    } else {
      previewEl.textContent = "No unread";
      previewEl.classList.add("conversation-preview-empty");
    }

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "conversation-delete-btn";
    deleteBtn.textContent = "";
    deleteBtn.title = "Conversation options";
    deleteBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      openInlineMenu(deleteBtn, [
        {
          label: "Delete conversation",
          action: () => hideConversationForCurrentUser(conv.id),
        },
      ]);
    });

    item.appendChild(avatarBtn);
    item.appendChild(nameEl);
    item.appendChild(previewEl);
    item.appendChild(deleteBtn);
    strip.appendChild(item);
  }

  // Ensure direct chats exist and render them as circular avatars
  users
    .filter((u) => u.id !== currentUser.id && !u.isAdmin)
    .forEach((other) => {
      const conv = ensureDirectConversation(currentUser.id, other.id);
      if (
        Array.isArray(conv.hiddenFor) &&
        conv.hiddenFor.includes(currentUser.id)
      ) {
        return;
      }
      createConversationItem(conv, other, other.displayName);
    });

  // Render group conversations as circular items as well
  conversations
    .filter((c) => c.isGroup)
    .forEach((conv) => {
      createConversationItem(conv, null, conv.name);
    });

  // Render Messenger-style list under the circles
  if (listEl) {
    conversations.forEach((conv) => {
      if (!Array.isArray(conv.messages) || conv.messages.length === 0) {
        return;
      }
      const lastMsg = conv.messages[conv.messages.length - 1];
      const usersArr = getUsers();

      let title = conv.name;
      if (!conv.isGroup) {
        const otherId = conv.participants.find((id) => id !== currentUser.id);
        const otherUser = usersArr.find((u) => u.id === otherId);
        title = otherUser?.displayName || "Conversation";
      }

      const fromUser = usersArr.find((u) => u.id === lastMsg.from);
      const isFromCurrent = lastMsg.from === currentUser.id;
      const prefix = isFromCurrent ? "You: " : (fromUser?.displayName ? fromUser.displayName + ": " : "");

      const time = new Date(lastMsg.timestamp);
      const hh = time.getHours().toString().padStart(2, "0");
      const mm = time.getMinutes().toString().padStart(2, "0");

      const row = document.createElement("div");
      row.className =
        "conversation-list-item" + (conv.id === activeId ? " active" : "");

      const titleRow = document.createElement("div");
      titleRow.className = "conversation-list-title-row";

      const nameEl = document.createElement("span");
      nameEl.className = "conversation-list-name";
      nameEl.textContent = truncateText(title, 18);

      const timeEl = document.createElement("span");
      timeEl.className = "conversation-list-time";
      timeEl.textContent = `${hh}:${mm}`;

      titleRow.appendChild(nameEl);
      titleRow.appendChild(timeEl);

      const preview = document.createElement("div");
      preview.className = "conversation-list-preview";
      preview.textContent = truncateText(prefix + lastMsg.text, 26);

      const lastRead =
        (conv.readState && conv.readState[currentUser.id]) || 0;
      const unreadCount = conv.messages.filter(
        (m) => m.from !== currentUser.id && (m.timestamp || 0) > lastRead
      ).length;

      if (unreadCount > 0) {
        const badge = document.createElement("span");
        badge.className = "conversation-list-unread-dot";
        badge.textContent = unreadCount > 9 ? "9+" : String(unreadCount);
        titleRow.appendChild(badge);
        row.classList.add("has-unread");
      }

      row.appendChild(titleRow);
      row.appendChild(preview);

      row.addEventListener("click", () => {
        openConversation(conv.id);
      });

      listEl.appendChild(row);
    });
  }
}

function hideConversationForCurrentUser(conversationId) {
  const currentUser = getCurrentUser();
  if (!currentUser) return;
  const map = getConversations();
  const conv = map[conversationId];
  if (!conv) return;

  const hiddenFor = Array.isArray(conv.hiddenFor) ? conv.hiddenFor : [];
  if (!hiddenFor.includes(currentUser.id)) {
    conv.hiddenFor = hiddenFor.concat(currentUser.id);
    map[conversationId] = conv;
    saveConversations(map);
  }

  const activeConv = getActiveConversation();
  if (activeConv && activeConv.id === conversationId) {
    setActiveConversation(null);
  }

  renderConversationStrip();
  renderActiveConversation();
}

function truncateText(text, maxLen) {
  if (!text) return "";
  return text.length > maxLen ? text.slice(0, maxLen - 1) + "…" : text;
}

function renderActiveConversation() {
  const currentUser = getCurrentUser();
  const conv = getActiveConversation();
  const titleEl = document.getElementById("active-conversation-name");
  const subEl = document.getElementById("active-conversation-sub");
  const messagesContainer = document.getElementById("messages-container");
  const typingIndicator = document.getElementById("typing-indicator");

  if (!currentUser) {
    titleEl.textContent = "Select a chat";
    subEl.textContent = "Choose a person or group to start messaging.";
    messagesContainer.innerHTML = "";
    if (typingIndicator) {
      typingIndicator.textContent = "";
    }
    setMessageComposerEnabled(false, "Log in to start messaging…");
    return;
  }

  if (!conv) {
    titleEl.textContent = "Select a chat";
    subEl.textContent = "Choose a person or group to start messaging.";
    messagesContainer.innerHTML =
      '<div class="empty-state"><div class="empty-state-title">No chat selected</div><div class="empty-state-sub">Pick a conversation on the left to view messages.</div></div>';
    if (typingIndicator) typingIndicator.textContent = "";
    setMessageComposerEnabled(false, "Select a chat to send a message…");
    return;
  }

  setMessageComposerEnabled(true, "Type a message…");

  const users = getUsers();
  let displayName = conv.name;
  if (!conv.isGroup) {
    const otherId = conv.participants.find((id) => id !== currentUser.id);
    const otherUser = users.find((u) => u.id === otherId);
    displayName = otherUser?.displayName || "Conversation";
  }

  titleEl.textContent = displayName;
  if (conv.isGroup) {
    const memberNames = conv.participants
      .map((id) => users.find((u) => u.id === id)?.displayName || "User")
      .join(", ");
    subEl.textContent = `Group · ${memberNames}`;
  } else {
    subEl.textContent = "Direct messages";
  }

  messagesContainer.innerHTML = "";
  let lastRenderedDay = null;
  if (!Array.isArray(conv.messages) || conv.messages.length === 0) {
    messagesContainer.innerHTML =
      '<div class="empty-state"><div class="empty-state-title">No messages yet</div><div class="empty-state-sub">Send the first message to start the conversation.</div></div>';
    return;
  }
  conv.messages.forEach((msg) => {
    const msgDate = new Date(msg.timestamp || Date.now());
    const dayKey = msgDate.toDateString();
    if (dayKey !== lastRenderedDay) {
      lastRenderedDay = dayKey;
      const divider = document.createElement("div");
      divider.className = "day-divider";
      divider.textContent = msgDate.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
      messagesContainer.appendChild(divider);
    }
    const row = document.createElement("div");
    row.className =
      "message-row" + (msg.from === currentUser.id ? " own" : "");
    row.dataset.messageId = msg.id;

    const bubble = document.createElement("div");
    bubble.className = "message-bubble";

    const author = users.find((u) => u.id === msg.from);
    const time = new Date(msg.timestamp);
    const hh = time.getHours().toString().padStart(2, "0");
    const mm = time.getMinutes().toString().padStart(2, "0");

    bubble.innerHTML = `
      <div>${msg.text}</div>
      <div class="message-meta">
        <span class="message-author">${author?.displayName || "User"}</span>
        <span>${hh}:${mm}</span>
      </div>
    `;

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "message-delete-btn";
    deleteBtn.title = "Message options";
    deleteBtn.textContent = "";
    deleteBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      openInlineMenu(deleteBtn, [
        {
          label: "Delete message",
          action: () => deleteMessageFromConversation(conv.id, msg.id),
        },
      ]);
    });

    bubble.appendChild(deleteBtn);
    row.appendChild(bubble);
    messagesContainer.appendChild(row);
  });

  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function deleteMessageFromConversation(conversationId, messageId) {
  const map = getConversations();
  const conv = map[conversationId];
  if (!conv || !Array.isArray(conv.messages)) return;

  const idx = conv.messages.findIndex((m) => m.id === messageId);
  if (idx === -1) return;

  conv.messages.splice(idx, 1);
  map[conversationId] = conv;
  saveConversations(map);

  renderConversationStrip();
  renderActiveConversation();
}

function markConversationAsRead(conversationId, userId) {
  const map = getConversations();
  const conv = map[conversationId];
  if (!conv) return;

  const lastMsg = Array.isArray(conv.messages)
    ? conv.messages[conv.messages.length - 1]
    : null;
  const lastTimestamp = lastMsg ? lastMsg.timestamp || Date.now() : Date.now();

  const readState =
    (conv.readState && typeof conv.readState === "object") || {};
  if (readState[userId] && readState[userId] >= lastTimestamp) {
    return;
  }

  readState[userId] = lastTimestamp;
  conv.readState = readState;
  map[conversationId] = conv;
  saveConversations(map);
}

function playMessageSound() {
  try {
    const audioCtx =
      window.__nsChatsAudioCtx ||
      new (window.AudioContext || window.webkitAudioContext)();
    window.__nsChatsAudioCtx = audioCtx;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.value = 700;
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    const now = audioCtx.currentTime;
    osc.start(now);
    osc.stop(now + 0.12);
  } catch (e) {
    // Ignore audio errors silently.
  }
}

let currentInlineMenu = null;

function closeInlineMenu() {
  if (currentInlineMenu && currentInlineMenu.parentElement) {
    currentInlineMenu.parentElement.removeChild(currentInlineMenu);
  }
  currentInlineMenu = null;
  document.removeEventListener("click", handleInlineMenuOutsideClick, true);
}

function handleInlineMenuOutsideClick(e) {
  if (!currentInlineMenu) return;
  if (!currentInlineMenu.contains(e.target)) {
    closeInlineMenu();
  }
}

function openInlineMenu(anchorEl, items) {
  closeInlineMenu();

  const menu = document.createElement("div");
  menu.className = "inline-menu";

  items.forEach((item) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "inline-menu-item";
    btn.textContent = item.label;
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      closeInlineMenu();
      if (typeof item.action === "function") {
        item.action();
      }
    });
    menu.appendChild(btn);
  });

  const rect = anchorEl.getBoundingClientRect();
  menu.style.position = "absolute";
  menu.style.top = `${rect.bottom + window.scrollY + 4}px`;
  menu.style.left = `${rect.right + window.scrollX - 120}px`;

  document.body.appendChild(menu);
  currentInlineMenu = menu;
  setTimeout(() => {
    document.addEventListener("click", handleInlineMenuOutsideClick, true);
  }, 0);
}

// Group modal rendering
function openGroupModal() {
  const modal = document.getElementById("group-modal");
  const list = document.getElementById("group-members-list");
  const currentUser = getCurrentUser();
  if (!currentUser) return;

  list.innerHTML = "";
  getUsers()
    .filter((u) => !u.isAdmin)
    .forEach((user) => {
      const label = document.createElement("label");
      label.className = "selectable-item";
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.value = user.id;
      if (user.id === currentUser.id) {
        checkbox.checked = true;
        checkbox.disabled = true;
      }
      const span = document.createElement("span");
      span.textContent = user.displayName;
      label.appendChild(checkbox);
      label.appendChild(span);
      list.appendChild(label);
    });

  openModal(modal, { initialFocusSelector: "#group-name-input" });
}

function closeGroupModal() {
  const modal = document.getElementById("group-modal");
  const form = document.getElementById("create-group-form");
  form.reset();
  closeModal(modal);
}

// Event wiring
function setupEventHandlers() {
  const openAdminBtn = document.getElementById("open-admin-btn");
  const adminBackBtn = document.getElementById("admin-back-btn");
  const loginBtn = document.getElementById("login-btn");
  const logoutBtn = document.getElementById("logout-btn");
  const addUserForm = document.getElementById("add-user-form");
  const saveUsersBtn = document.getElementById("save-users-btn");
  const applyThemeBtn = document.getElementById("apply-theme-btn");
  const messageForm = document.getElementById("message-form");
  const openGroupModalBtn = document.getElementById("open-group-modal-btn");
  const closeGroupModalBtn = document.getElementById("close-group-modal-btn");
  const groupModal = document.getElementById("group-modal");
  const createGroupForm = document.getElementById("create-group-form");
  const adminLoginModal = document.getElementById("admin-login-modal");
  const closeAdminLoginBtn = document.getElementById("close-admin-login-btn");
  const adminLoginForm = document.getElementById("admin-login-form");
  const adminCredentialsForm = document.getElementById(
    "admin-credentials-form"
  );
  const bgFileInput = document.getElementById("bg-image-file");
  const removeBgImageBtn = document.getElementById("remove-bg-image-btn");
  const resetPasswordModal = document.getElementById("reset-password-modal");
  const closeResetPasswordBtn = document.getElementById(
    "close-reset-password-btn"
  );
  const resetPasswordForm = document.getElementById("reset-password-form");
  const openProfileBtn = document.getElementById("open-profile-btn");
  const profileModal = document.getElementById("profile-modal");
  const closeProfileBtn = document.getElementById("close-profile-btn");
  const profileForm = document.getElementById("profile-form");
  const profileImageInput = document.getElementById("profile-image-input");
  const removeProfileImageBtn = document.getElementById(
    "remove-profile-image-btn"
  );
  const groupImageInput = document.getElementById("group-image-input");
  const mobileBackBtn = document.getElementById("mobile-back-btn");

  openAdminBtn.addEventListener("click", () => {
    openModal(adminLoginModal, { initialFocusSelector: "#admin-login-username" });
    document.getElementById("admin-login-error").textContent = "";
  });

  closeAdminLoginBtn.addEventListener("click", () => {
    closeModal(adminLoginModal);
  });

  adminLoginModal.addEventListener("click", (e) => {
    if (e.target === adminLoginModal || e.target.classList.contains("modal-backdrop")) {
      closeModal(adminLoginModal);
    }
  });

  adminLoginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const username = document
      .getElementById("admin-login-username")
      .value.trim();
    const password = document
      .getElementById("admin-login-password")
      .value.trim();
    const errorEl = document.getElementById("admin-login-error");

    const adminUser = getAdminUser();
    if (!adminUser || adminUser.username !== username || adminUser.password !== password) {
      errorEl.textContent = "Invalid admin credentials.";
      return;
    }

    errorEl.textContent = "";
    closeModal(adminLoginModal);
    showScreen("admin");
    renderAdminUserList();
    applyThemeToDom();

    // Prefill admin credentials form
    const adminDisplayInput = document.getElementById("admin-display-name");
    const adminUserInput = document.getElementById("admin-username-new");
    if (adminDisplayInput) adminDisplayInput.value = adminUser.displayName || "";
    if (adminUserInput) adminUserInput.value = adminUser.username || "";
    document.getElementById("admin-password-current").value = "";
    document.getElementById("admin-password-new").value = "";
    document.getElementById("admin-credentials-error").textContent = "";
  });

  adminBackBtn.addEventListener("click", () => {
    showScreen("splash");
  });

  loginBtn.addEventListener("click", () => {
    const usernameInput = document.getElementById("login-username");
    const passwordInput = document.getElementById("login-password");
    const errorEl = document.getElementById("login-error");
    const username = usernameInput.value.trim();
    const password = passwordInput.value.trim();

    if (!username || !password) {
      errorEl.textContent = "Please enter your username and password.";
      if (!username) usernameInput.focus();
      else passwordInput.focus();
      return;
    }

    const users = getUsers();
    const user = users.find(
      (u) => !u.isAdmin && u.username.toLowerCase() === username.toLowerCase()
    );
    if (!user) {
      errorEl.textContent = "User not found.";
      return;
    }
    if (user.password !== password) {
      errorEl.textContent = "Incorrect password.";
      return;
    }

    errorEl.textContent = "";
    setCurrentUser(user.id);
    updateCurrentUserHeader();
    showScreen("chat");
    renderConversationStrip();
    renderActiveConversation();
    applyThemeToDom();
  });

  // Allow Enter to submit login
  const loginUserInput = document.getElementById("login-username");
  const loginPassInput = document.getElementById("login-password");
  [loginUserInput, loginPassInput].forEach((el) => {
    if (!el) return;
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        loginBtn.click();
      }
    });
  });

  logoutBtn.addEventListener("click", () => {
    setCurrentUser(null);
    setActiveConversation(null);
    document.getElementById("login-password").value = "";
    document.getElementById("login-username").value = "";
    updateCurrentUserHeader();
    showScreen("splash");
  });

  addUserForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const displayName = document
      .getElementById("new-display-name")
      .value.trim();
    const username = document.getElementById("new-username").value.trim();
    const password = document.getElementById("new-password").value.trim();
    const errorEl = document.getElementById("add-user-error");

    if (!displayName || !username || !password) {
      errorEl.textContent = "Please fill in all fields.";
      return;
    }

    const users = getUsers();
    if (users.some((u) => u.username === username)) {
      errorEl.textContent = "Username is already taken.";
      return;
    }

    const newUser = {
      id: generateId("user"),
      displayName,
      username,
      password,
      isAdmin: false,
      avatar: "",
    };
    users.push(newUser);
    saveUsers(users);

    errorEl.textContent = "";
    addUserForm.reset();
    renderAdminUserList();
    renderLoginUserSelect();
  });

  saveUsersBtn.addEventListener("click", () => {
    const statusEl = document.getElementById("save-users-status");
    const users = getUsers();
    saveUsers(users);
    if (statusEl) {
      statusEl.textContent = "User changes saved.";
      setTimeout(() => {
        statusEl.textContent = "";
      }, 2500);
    }
  });

  applyThemeBtn.addEventListener("click", () => {
    const color = document.getElementById("bg-color-input").value || "#171c28";
    const urlValue = document.getElementById("bg-image-input").value.trim();
    const uploadedDataUrl = bgFileInput.dataset.imageDataUrl || "";
    const imageUrl = uploadedDataUrl || urlValue;
    saveJSON(STORAGE_KEYS.THEME, {
      color,
      imageUrl,
    });
    applyThemeToDom();
  });

  bgFileInput.addEventListener("change", () => {
    const file = bgFileInput.files && bgFileInput.files[0];
    if (!file) {
      delete bgFileInput.dataset.imageDataUrl;
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      bgFileInput.dataset.imageDataUrl = reader.result;
    };
    reader.readAsDataURL(file);
  });

  removeBgImageBtn.addEventListener("click", () => {
    document.getElementById("bg-image-input").value = "";
    bgFileInput.value = "";
    delete bgFileInput.dataset.imageDataUrl;
    const theme = loadJSON(STORAGE_KEYS.THEME, { color: "#171c28", imageUrl: "" });
    saveJSON(STORAGE_KEYS.THEME, { ...theme, imageUrl: "" });
    applyThemeToDom();
  });

  closeResetPasswordBtn.addEventListener("click", () => {
    closeResetPasswordModal();
  });

  resetPasswordModal.addEventListener("click", (e) => {
    if (
      e.target === resetPasswordModal ||
      e.target.classList.contains("modal-backdrop")
    ) {
      closeResetPasswordModal();
    }
  });

  resetPasswordForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const errorEl = document.getElementById("reset-password-error");
    const passwordInput = document.getElementById("reset-user-password");
    const newPassword = passwordInput.value.trim();
    if (!resetTargetUserId) {
      errorEl.textContent = "No user selected.";
      return;
    }
    if (!newPassword) {
      errorEl.textContent = "Password cannot be empty.";
      return;
    }
    const users = getUsers();
    const target = users.find((u) => u.id === resetTargetUserId);
    if (!target) {
      errorEl.textContent = "User not found.";
      return;
    }
    target.password = newPassword;
    saveUsers(users);
    errorEl.textContent = "Password reset successfully.";
    closeResetPasswordModal();
    renderAdminUserList();
  });

  if (openProfileBtn && profileModal && profileForm) {
    openProfileBtn.addEventListener("click", () => {
      const currentUser = getCurrentUser();
      const preview = document.getElementById("profile-avatar-preview");
      const errorEl = document.getElementById("profile-error");
      const statusInput = document.getElementById("profile-status-input");
      if (errorEl) errorEl.textContent = "";
      if (profileImageInput) {
        profileImageInput.value = "";
        delete profileImageInput.dataset.imageDataUrl;
      }
      if (preview && currentUser) {
        if (currentUser.avatar) {
          preview.style.backgroundImage = `url("${currentUser.avatar}")`;
        } else {
          preview.style.backgroundImage = "none";
        }
      }
      if (statusInput && currentUser) {
        statusInput.value = currentUser.status || "";
      }
      openModal(profileModal, { initialFocusSelector: "#profile-status-input" });
    });

    closeProfileBtn.addEventListener("click", () => {
      closeModal(profileModal);
    });

    profileModal.addEventListener("click", (e) => {
      if (
        e.target === profileModal ||
        e.target.classList.contains("modal-backdrop")
      ) {
        closeModal(profileModal);
      }
    });

    profileImageInput.addEventListener("change", () => {
      const file =
        profileImageInput.files && profileImageInput.files[0];
      const preview = document.getElementById("profile-avatar-preview");
      if (!file) {
        delete profileImageInput.dataset.imageDataUrl;
        if (preview) {
          preview.style.backgroundImage = "none";
        }
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        profileImageInput.dataset.imageDataUrl = reader.result;
        if (preview) {
          preview.style.backgroundImage = `url("${reader.result}")`;
        }
      };
      reader.readAsDataURL(file);
    });

    profileForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const errorEl = document.getElementById("profile-error");
      const currentUser = getCurrentUser();
      if (!currentUser) {
        if (errorEl) errorEl.textContent = "No user is logged in.";
        return;
      }
      const users = getUsers();
      const idx = users.findIndex((u) => u.id === currentUser.id);
      if (idx === -1) {
        if (errorEl) errorEl.textContent = "User not found.";
        return;
      }

      const statusInput = document.getElementById("profile-status-input");
      const dataUrl = profileImageInput.dataset.imageDataUrl || "";
      const statusValue = statusInput ? statusInput.value.trim() : "";

      users[idx] = {
        ...users[idx],
        avatar: dataUrl || users[idx].avatar || "",
        status: statusValue,
      };
      saveUsers(users);
      closeModal(profileModal);
      updateCurrentUserHeader();
      renderConversationStrip();
    });

    removeProfileImageBtn.addEventListener("click", () => {
      const currentUser = getCurrentUser();
      const errorEl = document.getElementById("profile-error");
      if (!currentUser) {
        if (errorEl) errorEl.textContent = "No user is logged in.";
        return;
      }
      const users = getUsers();
      const idx = users.findIndex((u) => u.id === currentUser.id);
      if (idx === -1) {
        if (errorEl) errorEl.textContent = "User not found.";
        return;
      }
      users[idx] = { ...users[idx], avatar: "" };
      saveUsers(users);
      const preview = document.getElementById("profile-avatar-preview");
      if (preview) {
        preview.style.backgroundImage = "none";
      }
      if (profileImageInput) {
        profileImageInput.value = "";
        delete profileImageInput.dataset.imageDataUrl;
      }
      updateCurrentUserHeader();
      renderConversationStrip();
    });
  }

  if (groupImageInput) {
    groupImageInput.addEventListener("change", () => {
      const file = groupImageInput.files && groupImageInput.files[0];
      const preview = document.getElementById("group-avatar-preview");
      if (!file) {
        delete groupImageInput.dataset.imageDataUrl;
        if (preview) {
          preview.style.backgroundImage = "none";
        }
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        groupImageInput.dataset.imageDataUrl = reader.result;
        if (preview) {
          preview.style.backgroundImage = `url("${reader.result}")`;
        }
      };
      reader.readAsDataURL(file);
    });
  }

  if (mobileBackBtn) {
    mobileBackBtn.addEventListener("click", () => {
      const chatScreen = document.getElementById("chat-screen");
      if (chatScreen) {
        chatScreen.classList.remove("chat-show-chat-only");
      }
      setActiveConversation(null);
      renderConversationStrip();
      renderActiveConversation();
    });
  }

  adminCredentialsForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const admin = getAdminUser();
    const errorEl = document.getElementById("admin-credentials-error");
    if (!admin) {
      errorEl.textContent = "Admin user not found.";
      return;
    }

    const displayName = document
      .getElementById("admin-display-name")
      .value.trim();
    const username = document
      .getElementById("admin-username-new")
      .value.trim();
    const currentPassword = document
      .getElementById("admin-password-current")
      .value.trim();
    const newPassword = document
      .getElementById("admin-password-new")
      .value.trim();

    if (currentPassword !== admin.password) {
      errorEl.textContent = "Current password is incorrect.";
      return;
    }

    if (!username) {
      errorEl.textContent = "Admin username cannot be empty.";
      return;
    }

    const users = getUsers();
    const usernameTaken = users.some(
      (u) =>
        u.id !== admin.id &&
        u.username.toLowerCase() === username.toLowerCase()
    );
    if (usernameTaken) {
      errorEl.textContent = "That username is already used by another user.";
      return;
    }

    admin.displayName = displayName || admin.displayName;
    admin.username = username;
    if (newPassword) {
      admin.password = newPassword;
    }

    const updatedUsers = users.map((u) => (u.id === admin.id ? admin : u));
    saveUsers(updatedUsers);
    errorEl.textContent = "Admin credentials updated.";
  });

  // Password show / hide toggles
  document.querySelectorAll(".password-toggle").forEach((btn) => {
    const targetId = btn.dataset.target;
    const input = document.getElementById(targetId);
    if (!input) return;
    btn.addEventListener("click", () => {
      const isPassword = input.type === "password";
      input.type = isPassword ? "text" : "password";
      btn.textContent = isPassword ? "Hide" : "Show";
    });
  });

  messageForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("message-input");
    const text = input.value.trim();
    const currentUser = getCurrentUser();
    if (!text || !currentUser) return;
    const conv = getActiveConversation();
    if (!conv) return;

    conv.messages.push({
      id: generateId("msg"),
      from: currentUser.id,
      text,
      timestamp: Date.now(),
    });

    const map = getConversations();
    map[conv.id] = conv;
    saveConversations(map);
    input.value = "";
    const typingIndicatorEl = document.getElementById("typing-indicator");
    if (typingIndicatorEl) {
      typingIndicatorEl.textContent = "";
    }
    playMessageSound();
    renderConversationStrip();
    renderActiveConversation();
  });

  const messageInput = document.getElementById("message-input");
  if (messageInput) {
    let typingTimeoutId = null;
    messageInput.addEventListener("input", () => {
      const typingEl = document.getElementById("typing-indicator");
      const text = messageInput.value;
      if (!typingEl) return;
      if (text.trim().length > 0) {
        typingEl.textContent = "You are typing…";
        if (typingTimeoutId) {
          clearTimeout(typingTimeoutId);
        }
        typingTimeoutId = setTimeout(() => {
          typingEl.textContent = "";
        }, 2000);
      } else {
        typingEl.textContent = "";
        if (typingTimeoutId) {
          clearTimeout(typingTimeoutId);
          typingTimeoutId = null;
        }
      }
    });
  }

  const emojiToggleBtn = document.getElementById("emoji-toggle-btn");
  const emojiPicker = document.getElementById("emoji-picker");
  if (emojiToggleBtn && emojiPicker && messageForm) {
    emojiToggleBtn.addEventListener("click", () => {
      emojiPicker.classList.toggle("hidden");
    });
    emojiPicker.querySelectorAll(".emoji-option").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!messageInput) return;
        messageInput.value = (messageInput.value || "") + btn.textContent;
        messageInput.focus();
        const typingEl = document.getElementById("typing-indicator");
        if (typingEl) {
          typingEl.textContent = "You are typing…";
        }
      });
    });
  }

  openGroupModalBtn.addEventListener("click", () => {
    if (!getCurrentUser()) return;
    openGroupModal();
  });

  closeGroupModalBtn.addEventListener("click", () => {
    closeGroupModal();
  });

  groupModal.addEventListener("click", (e) => {
    if (e.target === groupModal || e.target.classList.contains("modal-backdrop")) {
      closeGroupModal();
    }
  });

  createGroupForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const nameInput = document.getElementById("group-name-input");
    const name = nameInput.value.trim();
    const currentUser = getCurrentUser();
    if (!name || !currentUser) return;

    const checkboxes = Array.from(
      document.querySelectorAll("#group-members-list input[type='checkbox']")
    );
    const memberIds = checkboxes
      .filter((c) => c.checked)
      .map((c) => c.value);

    if (!memberIds.includes(currentUser.id)) {
      memberIds.push(currentUser.id);
    }
    if (memberIds.length < 2) {
      return;
    }

    const avatarDataUrl =
      (document.getElementById("group-image-input") &&
        document.getElementById("group-image-input").dataset
          .imageDataUrl) ||
      "";

    const conv = createGroupConversation(name, memberIds, avatarDataUrl);
    setActiveConversation(conv.id);
    closeGroupModal();
    renderConversationStrip();
    renderActiveConversation();
  });

  // Global keyboard UX: Escape closes modals/menus, and modals trap focus.
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      const emojiPicker = document.getElementById("emoji-picker");
      if (emojiPicker && !emojiPicker.classList.contains("hidden")) {
        emojiPicker.classList.add("hidden");
        return;
      }
      if (currentInlineMenu) {
        closeInlineMenu();
        return;
      }
      if (activeModalEl) {
        // Use existing close routines when possible.
        if (activeModalEl.id === "reset-password-modal") closeResetPasswordModal();
        else closeModal(activeModalEl);
      }
      return;
    }
    if (activeModalEl) {
      trapFocusInModal(activeModalEl, e);
    }
  });
}

// Boot
document.addEventListener("DOMContentLoaded", () => {
  ensureInitialData();
  applyThemeToDom();
  renderLoginUserSelect();
  renderAdminUserList();
  setupEventHandlers();

  const existingUser = getCurrentUser();
  if (existingUser) {
    updateCurrentUserHeader();
    showScreen("chat");
    renderConversationStrip();
    renderActiveConversation();
  } else {
    showScreen("splash");
  }
  // Start simulated random messages for all users while the app is open.
  startRandomIncomingMessages();
});

