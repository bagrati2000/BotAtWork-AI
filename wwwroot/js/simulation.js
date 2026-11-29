// wwwroot/js/simulation.js

// -----------------------------
// Config
// -----------------------------
const API = {
    generateQuestion: "/api/Chat/GenerateQuestion",
    dalle: "/api/Chat/Dalle",
    chat: "/api/Chat"
};

// How many questions in the quiz (assignment requirement)
const TOTAL_STEPS = 5;

// -----------------------------
// State
// -----------------------------
let stage = 1;                  // 1..4
let currentStep = 1;            // quiz step 1..5 (inside stage 2)
let askedQuestions = [];        // keep texts to prevent repeats
let currentQuestion = null;     // QuizQuestion JSON from backend
let selectedIndex = null;       // 0..3
let locked = false;             // prevent double submit

// Scenario context (Stage 2 form)
let scenarioContext = {
    targetRole: "",
    achievements: [],
    nextStepRequest: ""
};

// Chat (Stage 3)
let conversationHistory = [];   // [{role:"user"/"assistant", content:"..."}]

// -----------------------------
// DOM helpers (existing)
// -----------------------------
const elStepLabel = document.getElementById("simStepLabel");
const elPercentLabel = document.getElementById("simPercentLabel");
const elProgressBar = document.getElementById("simProgressBar");

const elQuestionText = document.getElementById("questionText");
const elOptionsList = document.getElementById("optionsList");

const elFeedback = document.getElementById("simFeedback");
const btnSubmit = document.getElementById("btnSubmit");
const btnNext = document.getElementById("btnNext");

const imgQuestion = document.getElementById("questionImage");

//  NEW: chat history container
const chatHistoryEl = document.getElementById("chatHistory");

// Stage containers
const stage1El = document.getElementById("stage1");
const stage2FormEl = document.getElementById("stage2Form");
const stage2QuizEl = document.getElementById("stage2Quiz");
const stage3ChatEl = document.getElementById("stage3Chat");
const stage4FeedbackEl = document.getElementById("stage4Feedback");

// Stage 1
const btnStage1Continue = document.getElementById("btnStage1Continue");

// Stage 2 form
const inputTargetRole = document.getElementById("targetRole");
const inputAchievements = document.getElementById("achievements");
const inputNextStep = document.getElementById("nextStepRequest");
const btnStartQuiz = document.getElementById("btnStartQuiz");

// Stage 3 chat
const chatInput = document.getElementById("chatInput");
const btnSendChat = document.getElementById("btnSendChat");
const btnEndSimulation = document.getElementById("btnEndSimulation");

// Stage 4
const btnGetFeedback = document.getElementById("btnGetFeedback");
const btnRestart = document.getElementById("btnRestart");

// -----------------------------
// Init
// -----------------------------
document.addEventListener("DOMContentLoaded", async () => {
    // bind quiz buttons
    btnSubmit.addEventListener("click", onSubmit);
    btnNext.addEventListener("click", onNext);

    // bind stages buttons
    btnStage1Continue.addEventListener("click", onStage1Continue);
    btnStartQuiz.addEventListener("click", onStartQuiz);

    btnSendChat.addEventListener("click", onSendChat);
    btnEndSimulation.addEventListener("click", onEndSimulation);

    btnGetFeedback.addEventListener("click", onGetFeedback);
    btnRestart.addEventListener("click", onRestart);

    //  bind range outputs (Stage 4)
    bindRange("rateClarity", "valClarity");
    bindRange("rateValue", "valValue");
    bindRange("rateObjections", "valObjections");
    bindRange("rateNextStep", "valNext");

    // start at Stage 1
    showStage(1);
    setFacilitatorIntro();
    updateProgressUI();
});

function bindRange(rangeId, outId) {
    const r = document.getElementById(rangeId);
    const o = document.getElementById(outId);
    if (!r || !o) return;
    o.textContent = r.value;
    r.addEventListener("input", () => o.textContent = r.value);
}

// -----------------------------
// Stage helpers
// -----------------------------
function showStage(n) {
    stage = n;

    if (stage1El) stage1El.classList.toggle("d-none", n !== 1);

    //  Stage 2: НЕ трогаем stage2FormEl/stage2QuizEl здесь!
    // Они управляются enterStage2Form / enterStage2Quiz
    if (n !== 2) {
        if (stage2FormEl) stage2FormEl.classList.add("d-none");
        if (stage2QuizEl) stage2QuizEl.classList.add("d-none");
    }

    if (stage3ChatEl) stage3ChatEl.classList.toggle("d-none", n !== 3);
    if (stage4FeedbackEl) stage4FeedbackEl.classList.toggle("d-none", n !== 4);
}

function isQuizMode() {
    // Stage 2 has 2 parts: form and quiz.
    // We treat "quiz mode" when stage2Form is hidden and stage2Quiz is visible.
    return stage === 2 && stage2FormEl && stage2FormEl.classList.contains("d-none");
}

function enterStage2Form() {
    if (stage2FormEl) stage2FormEl.classList.remove("d-none");
    if (stage2QuizEl) stage2QuizEl.classList.add("d-none");
    showStage(2);
}

function enterStage2Quiz() {
    if (stage2FormEl) stage2FormEl.classList.add("d-none");
    if (stage2QuizEl) stage2QuizEl.classList.remove("d-none");
    showStage(2);
}

// -----------------------------
// UI update (UPDATED to 4 stages + quiz inside stage 2)
// -----------------------------
function updateProgressUI() {
    // Base percent by stage (simple, clear)
    let percent = 0;
    if (stage === 1) percent = 0;
    if (stage === 2) percent = 25;
    if (stage === 3) percent = 60;
    if (stage === 4) percent = 85;

    // If we are inside Stage 2 quiz, show quiz progress
    if (stage === 2 && isQuizMode()) {
        percent = Math.round((currentStep - 1) / TOTAL_STEPS * 100);
        elStepLabel.textContent = `Stage 2 of 4 — Quiz ${currentStep} of ${TOTAL_STEPS}`;
    } else {
        elStepLabel.textContent = `Stage ${stage} of 4`;
    }

    elPercentLabel.textContent = `${percent}%`;
    elProgressBar.style.width = `${percent}%`;
    elProgressBar.parentElement.setAttribute("aria-valuenow", String(percent));
}

function setLoadingUI(isLoading) {
    locked = isLoading;

    btnSubmit.disabled = isLoading;
    btnNext.disabled = isLoading;

    if (isLoading) {
        btnSubmit.textContent = "Loading...";
    } else {
        btnSubmit.textContent = "Submit";
    }
}

function resetFeedback() {
    elFeedback.classList.add("d-none");
    elFeedback.textContent = "";
    elFeedback.classList.remove("sim-feedback-correct", "sim-feedback-wrong");
}

function showFeedback(isCorrect, text) {
    elFeedback.classList.remove("d-none");
    elFeedback.textContent = text;
    elFeedback.classList.toggle("sim-feedback-correct", isCorrect);
    elFeedback.classList.toggle("sim-feedback-wrong", !isCorrect);
}

function resetSelection() {
    selectedIndex = null;
    const buttons = elOptionsList.querySelectorAll(".sim-option");
    buttons.forEach(b => b.classList.remove("sim-option-selected"));
}

function renderOptions(options) {
    elOptionsList.innerHTML = "";

    options.forEach((text, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "sim-option";
        btn.dataset.option = String(idx);
        btn.textContent = text;

        btn.addEventListener("click", () => {
            if (locked) return;
            selectedIndex = idx;

            elOptionsList.querySelectorAll(".sim-option").forEach(b => b.classList.remove("sim-option-selected"));
            btn.classList.add("sim-option-selected");
        });

        elOptionsList.appendChild(btn);
    });
}

function setButtonsForQuestion() {
    btnSubmit.classList.remove("d-none");
    btnNext.classList.add("d-none");
    btnSubmit.disabled = false;
}

function setButtonsAfterSubmit() {
    btnSubmit.classList.add("d-none");
    btnNext.classList.remove("d-none");
}

// -----------------------------
//  Chat history helpers (keeps previous messages)
// -----------------------------
function clearChat() {
    if (!chatHistoryEl) return;
    chatHistoryEl.innerHTML = "";
}

function appendChatMessage(role, label, text) {
    if (!chatHistoryEl) return;

    const bubble = document.createElement("div");
    bubble.className = "sim-bubble " + (role === "user" ? "sim-bubble-user ms-auto" : "sim-bubble-manager");

    const lab = document.createElement("div");
    lab.className = "sim-bubble-label" + (role === "user" ? " text-end" : "");
    lab.textContent = label;

    const body = document.createElement("div");
    body.className = "sim-bubble-text";
    body.textContent = text;

    bubble.appendChild(lab);
    bubble.appendChild(body);

    chatHistoryEl.appendChild(bubble);

    chatHistoryEl.scrollTop = chatHistoryEl.scrollHeight;
}

// -----------------------------
// Facilitator texts (Stage 1/2/4)
// -----------------------------
function setFacilitatorIntro() {
    clearChat();
    appendChatMessage(
        "assistant",
        "Bot@Work",
        "Hi — I’m Bot@Work. We’ll practice a promotion conversation in a safe simulation.\n\n" +
        "The job market is changing fast, roles evolve, and you need to communicate your value and take initiative.\n\n" +
        "We’ll go through four stages: framing, goal & strategy, live role-play, and feedback.\n\n" +
        "Click Continue to begin."
    );
}

function setFacilitatorStage2() {
    clearChat();
    appendChatMessage(
        "assistant",
        "Bot@Work",
        "Stage 2: define your goal and strategy.\n\n" +
        "Write the role you want, measurable results you achieved, and the next step you want from your manager.\n\n" +
        "Then you’ll answer 5 short knowledge-check questions before the role-play."
    );
}

function setManagerStage3Start() {
    clearChat();
    appendChatMessage(
        "assistant",
        "Bot@Work",
        "Alright. Let’s talk.\nStart the conversation: what role are you aiming for, and what results support your ask?"
    );
}

function setFacilitatorStage4() {
    clearChat();
    appendChatMessage(
        "assistant",
        "Bot@Work",
        "Stage 4: self-rating and feedback.\n\n" +
        "First, rate yourself (1–5). Then click “Get NAO Feedback”.\n" +
        "Your feedback will appear here as the final message."
    );
}

// -----------------------------
// Stage events
// -----------------------------
function onStage1Continue() {
    enterStage2Form();
    setFacilitatorStage2();
    updateProgressUI();
}

async function onStartQuiz() {
    if (!collectScenarioContext()) return;

    // Start quiz (Stage 2 - Quiz)
    currentStep = 1;
    askedQuestions = [];
    currentQuestion = null;
    selectedIndex = null;

    enterStage2Quiz();
    updateProgressUI();

    await loadStep();
}

// -----------------------------
// Scenario context (Stage 2 form)
// -----------------------------
function collectScenarioContext() {
    const role = (inputTargetRole?.value || "").trim();
    const next = (inputNextStep?.value || "").trim();
    const ach = (inputAchievements?.value || "")
        .split("\n")
        .map(s => s.trim())
        .filter(s => s.length > 0);

    if (!role) {
        alert("Please enter Target Role.");
        return false;
    }

    if (ach.length < 2) {
        alert("Please enter at least 2 achievements/results (one per line).");
        return false;
    }

    if (!next) {
        alert("Please enter Requested Next Step.");
        return false;
    }

    scenarioContext.targetRole = role;
    scenarioContext.achievements = ach;
    scenarioContext.nextStepRequest = next;

    return true;
}

// -----------------------------
// API calls
// -----------------------------
async function postJson(url, bodyObj) {
    const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bodyObj)
    });

    if (!res.ok) {
        const text = await res.text();
        throw new Error(`HTTP ${res.status}: ${text}`);
    }

    return await res.json();
}

async function fetchNewQuestion() {
    // backend now supports context fields (we pass them, nothing else changes)
    return await postJson(API.generateQuestion, {
        askedQuestions,
        targetRole: scenarioContext.targetRole,
        achievements: scenarioContext.achievements,
        nextStepRequest: scenarioContext.nextStepRequest
    });
}

async function fetchImageUrl(storyPrompt) {
    const data = await postJson(API.dalle, { storyPrompt });
    return data.url || "";
}

async function sendChatMessage(mode, questionText) {
    // backend: POST /api/Chat, returns { answer: "..." }
    return await postJson(API.chat, {
        question: questionText,
        mode: mode, // "manager" | "facilitator"
        scenarioContext: scenarioContext,
        conversationHistory: conversationHistory
    });
}

// -----------------------------
// Main quiz flow (Stage 2 Quiz)
// -----------------------------
async function loadStep() {
    updateProgressUI();
    resetFeedback();
    resetSelection();
    setButtonsForQuestion();
    hideImage();

    try {
        setLoadingUI(true);

        const q = await fetchNewQuestion();
        currentQuestion = q;

        if (q.question && !askedQuestions.includes(q.question)) {
            askedQuestions.push(q.question);
        }

        elQuestionText.textContent = q.question;
        renderOptions(q.options);

        if (q.imagePrompt && q.imagePrompt.trim().length > 0) {
            try {
                const url = await fetchImageUrl(q.imagePrompt);
                if (url) showImage(url);
            } catch (e) {
                console.warn("DALL-E error:", e.message);
            }
        }

    } catch (e) {
        console.error(e);
        elQuestionText.textContent = "Failed to load question.";
        showFeedback(false, "Server error. Check Swagger / console and try again.");
    } finally {
        setLoadingUI(false);
    }
}

function onSubmit() {
    if (locked) return;
    if (!currentQuestion) return;

    if (selectedIndex === null) {
        showFeedback(false, "Please choose an option before submitting.");
        return;
    }

    const correct = (selectedIndex === currentQuestion.correctAnswer);

    const explanation = currentQuestion.explanation || "";
    const msg = correct
        ? `✅ Correct. ${explanation}`
        : `❌ Not quite. ${explanation}`;

    showFeedback(correct, msg);
    setButtonsAfterSubmit();
}

async function onNext() {
    if (locked) return;

    if (currentStep >= TOTAL_STEPS) {
        // quiz finished -> Stage 3
        showFeedback(true, "Great. Now we start the live role-play.");
        btnNext.classList.add("d-none");

        stage = 3;
        showStage(3);
        updateProgressUI();

        // Stage 3 start
        conversationHistory = [];
        setManagerStage3Start();
        return;
    }

    currentStep += 1;
    await loadStep();
}

// -----------------------------
// Stage 3 Chat (Manager role-play)
// -----------------------------
async function onSendChat() {
    if (locked) return;

    const text = (chatInput?.value || "").trim();
    if (!text) return;

    chatInput.value = "";

    //  show as chat history
    appendChatMessage("user", "You", text);

    // add to history
    conversationHistory.push({ role: "user", content: text });

    try {
        locked = true;
        if (btnSendChat) btnSendChat.disabled = true;

        const res = await sendChatMessage("manager", text);
        const answer = res.answer || "";

        appendChatMessage("assistant", "Bot@Work", answer);
        conversationHistory.push({ role: "assistant", content: answer });

    } catch (e) {
        console.error(e);
        appendChatMessage("assistant", "Bot@Work", "Server error. Check Swagger / console.");
    } finally {
        locked = false;
        if (btnSendChat) btnSendChat.disabled = false;
    }
}

function onEndSimulation() {
    // move to Stage 4 (feedback)
    stage = 4;
    showStage(4);
    updateProgressUI();
    setFacilitatorStage4();
}

// -----------------------------
// Stage 4 Feedback (Facilitator)
// -----------------------------
async function onGetFeedback() {
    if (locked) return;

    const clarity = document.getElementById("rateClarity")?.value || "3";
    const value = document.getElementById("rateValue")?.value || "3";
    const objections = document.getElementById("rateObjections")?.value || "3";
    const next = document.getElementById("rateNextStep")?.value || "3";

    // user summary bubble first, so feedback comes last
    appendChatMessage(
        "user",
        "You",
        `My self-rating:\n- Clarity of ask: ${clarity}/5\n- Value framing: ${value}/5\n- Handling objections: ${objections}/5\n- Next step: ${next}/5`
    );

    const prompt =
        "Give structured feedback for the learner after a promotion role-play.\n" +
        "Use the following self-ratings (1–5):\n" +
        `- clarity of ask: ${clarity}\n` +
        `- value framing: ${value}\n` +
        `- handling objections: ${objections}\n` +
        `- next step: ${next}\n\n` +
        "Provide:\n" +
        "1) one strength\n" +
        "2) one improvement\n" +
        "3) one next practice goal (very specific)\n" +
        "Keep it short and practical.";

    try {
        locked = true;
        if (btnGetFeedback) btnGetFeedback.disabled = true;

        const res = await sendChatMessage("facilitator", prompt);
        const answer = res.answer || "";

        // feedback bubble LAST
        appendChatMessage("assistant", "Bot@Work", answer);

    } catch (e) {
        console.error(e);
        appendChatMessage("assistant", "Bot@Work", "Server error. Check Swagger / console.");
    } finally {
        locked = false;
        if (btnGetFeedback) btnGetFeedback.disabled = false;
    }
}

// -----------------------------
// Restart
// -----------------------------
function onRestart() {
    stage = 1;
    currentStep = 1;
    askedQuestions = [];
    currentQuestion = null;
    selectedIndex = null;
    locked = false;

    scenarioContext = { targetRole: "", achievements: [], nextStepRequest: "" };
    conversationHistory = [];

    if (inputTargetRole) inputTargetRole.value = "";
    if (inputAchievements) inputAchievements.value = "";
    if (inputNextStep) inputNextStep.value = "";

    // reset quiz ui
    if (elQuestionText) elQuestionText.textContent = "";
    if (elOptionsList) elOptionsList.innerHTML = "";
    hideImage();
    resetFeedback();

    showStage(1);
    setFacilitatorIntro();
    updateProgressUI();
}

// -----------------------------
// Image helpers
// -----------------------------
function showImage(url) {
    imgQuestion.src = url;
    imgQuestion.classList.remove("d-none");
}

function hideImage() {
    imgQuestion.src = "";
    imgQuestion.classList.add("d-none");
}