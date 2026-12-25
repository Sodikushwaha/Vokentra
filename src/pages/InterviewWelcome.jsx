import { useEffect, useRef, useState } from "react";
import "bootstrap/dist/css/bootstrap.min.css";
import {
  endInterview,
  getDepartments,
  getNextInterviewQuestion,
  saveInterviewAnswer,
  startInterview,
} from "../services/authApi";

const defaultUser = {
  name: "Yelena Sharma",
  experience: "Fresher",
  preferredLanguage: "English",
};

const fallbackRoles = [
  "UI/UX Designer",
  "Frontend Developer",
  "Backend Developer",
  "Full Stack Developer",
  "Data Analyst",
  "Product Manager",
  "Digital Marketing",
  "HR Executive",
];

const types = [
  { id: "Mixed", title: "Mixed", text: "Technical and behavioral questions" },
  { id: "Technical", title: "Technical", text: "Skills and problem solving" },
  { id: "Behavioral", title: "Behavioral", text: "Teamwork, stories, soft skills" },
  { id: "Objective", title: "Objective", text: "Multiple-choice questions" },
];

const durations = [15, 30, 45];

const steps = [
  { title: "Answer on video", text: "The AI interviewer asks one question at a time. Speak your answer like a real interview." },
  { title: "Get follow-ups", text: "Depending on your answer, the AI may ask a follow-up question." },
  { title: "See your score", text: "At the end you get a score with technical, clarity, emotion, communication and confidence breakdown." },
];

export default function InterviewWelcome({ auth, user = defaultUser, onBack }) {
  const [departments, setDepartments] = useState([]);
  const [departmentId, setDepartmentId] = useState(auth?.user?.preferredDepartment?._id || auth?.user?.preferredDepartment || "");
  const [departmentLoading, setDepartmentLoading] = useState(true);
  const [departmentError, setDepartmentError] = useState("");
  const [role, setRole] = useState("");
  const [type, setType] = useState("Mixed");
  const [duration, setDuration] = useState(30);
  const [language, setLanguage] = useState(user.preferredLanguage);
  const [agree, setAgree] = useState(false);

  const [activeInterview, setActiveInterview] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [interviewStage, setInterviewStage] = useState("setup");
  const [answer, setAnswer] = useState("");
  const [interviewError, setInterviewError] = useState("");
  const [answerLoading, setAnswerLoading] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(true);

  const [camStatus, setCamStatus] = useState("idle"); // idle | loading | ready | denied
  const [level, setLevel] = useState(0);
  const [starting, setStarting] = useState(false);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const audioCtxRef = useRef(null);
  const rafRef = useRef(null);
  const recognitionRef = useRef(null);
  const hasAnnouncedIntroRef = useRef(false);
  const voiceBaseAnswerRef = useRef("");
  const voiceAnswerRef = useRef("");
  const voiceSilenceTimerRef = useRef(null);
  const autoSubmitLockRef = useRef(false);
  const nextQuestionHandlerRef = useRef(null);
  const firstName = user.name.split(" ")[0];

  const speakText = (text, onDone) => {
    if (!("speechSynthesis" in window)) {
      onDone?.();
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language === "Hindi" ? "hi-IN" : "en-IN";
    utterance.rate = language === "Hindi" ? 0.88 : 0.86;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => {
      setIsSpeaking(false);
      onDone?.();
    };
    utterance.onerror = () => {
      setIsSpeaking(false);
      onDone?.();
    };
    window.speechSynthesis.speak(utterance);
  };

  const stopDevices = () => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    audioCtxRef.current?.close().catch(() => {});
    streamRef.current = null;
    audioCtxRef.current = null;
  };

  useEffect(() => stopDevices, []);

  useEffect(() => {
    if (!("speechSynthesis" in window)) setVoiceSupported(false);

    return () => {
      window.speechSynthesis?.cancel();
      recognitionRef.current?.stop();
    };
  }, []);

  useEffect(() => {
    if (videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [interviewStage, currentQuestion]);

  useEffect(() => {
    if (!activeInterview || interviewStage !== "question" || !currentQuestion) return;

    const questionPrefix =
      language === "Hindi" ? "प्रश्न" : "Question";

    const spokenText = `${questionPrefix} ${currentQuestion.questionNumber}. ${currentQuestion.question}`;

    if (currentQuestion.options?.length) {
      const optionsText = currentQuestion.options
        .map((option, index) => `${index + 1}. ${option}`)
        .join(". ");
      speakText(`${spokenText}. ${language === "Hindi" ? "विकल्प हैं" : "The options are"}. ${optionsText}`);
    } else {
      speakText(spokenText, () => {
        setTimeout(() => {
          if (!isListening && !answerLoading) toggleVoiceAnswer();
        }, 700);
      });
    }
  }, [activeInterview, currentQuestion, interviewStage, language]);

  useEffect(() => {
    let active = true;
    getDepartments()
      .then((items) => {
        if (!active) return;
        const available = items.filter((department) => department.isActive);
        setDepartments(available);

        const preferredId = auth?.user?.preferredDepartment?._id || auth?.user?.preferredDepartment;
        const selectedDepartment = available.find((department) => department._id === preferredId) || available[0];
        if (selectedDepartment) {
          setDepartmentId(selectedDepartment._id);
          const firstRole = selectedDepartment.roles.find((item) => item.isActive);
          if (firstRole) setRole(firstRole.roleName);
        }
      })
      .catch((error) => {
        if (active) setDepartmentError(error.message || "Could not load interview departments");
      })
      .finally(() => {
        if (active) setDepartmentLoading(false);
      });

    return () => {
      active = false;
    };
  }, [auth?.user?.preferredDepartment]);

  const selectedDepartment = departments.find((department) => department._id === departmentId);
  const roles = selectedDepartment?.roles.filter((item) => item.isActive).map((item) => item.roleName) || fallbackRoles;

  const enableDevices = async () => {
    setCamStatus("loading");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;

      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      audioCtxRef.current = ctx;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        setLevel(Math.min(100, Math.round(avg * 2.2)));
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();
      setCamStatus("ready");
    } catch {
      setCamStatus("denied");
    }
  };

  const toggleVoiceAnswer = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setInterviewError("Voice input is not supported in this browser. Please type your answer.");
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = language === "Hindi" ? "hi-IN" : "en-IN";
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onstart = () => setIsListening(true);
    recognition.onresult = (event) => {
      let transcript = "";
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        transcript += event.results[index][0].transcript + " ";
      }
      const completeAnswer = `${voiceBaseAnswerRef.current} ${transcript.trim()}`.trim();
      voiceAnswerRef.current = completeAnswer;
      setAnswer(completeAnswer);

      clearTimeout(voiceSilenceTimerRef.current);
      voiceSilenceTimerRef.current = setTimeout(() => {
        recognition.stop();
      }, 1800);
    };
    recognition.onerror = () => {
      setIsListening(false);
      setInterviewError("Voice input stopped. Try again or type your answer.");
    };
    recognition.onend = () => {
      setIsListening(false);
      clearTimeout(voiceSilenceTimerRef.current);

      if (voiceAnswerRef.current.trim() && !autoSubmitLockRef.current) {
        autoSubmitLockRef.current = true;
        nextQuestionHandlerRef.current?.(voiceAnswerRef.current.trim());
      }
    };
    recognitionRef.current = recognition;
    voiceBaseAnswerRef.current = answer;
    recognition.start();
  };

  const replayQuestion = () => {
    if (!currentQuestion) return;
    const optionsText = currentQuestion.options?.length
      ? `. ${language === "Hindi" ? "विकल्प हैं" : "The options are"}: ${currentQuestion.options
          .map((option, index) => `${index + 1}. ${option}`)
          .join(". ")}`
      : "";
    speakText(
      `${language === "Hindi" ? "प्रश्न" : "Question"} ${currentQuestion.questionNumber}. ${currentQuestion.question}${optionsText}`
    );
  };

  const canStart = camStatus === "ready" && agree && !starting && Boolean(departmentId) && Boolean(role);

  const handleStart = async () => {
    if (!departmentId || !role) {
      setInterviewError("Select an interview department and role.");
      return;
    }

    setStarting(true);
    setInterviewError("");
    try {
      const experienceLevel =
        user.experience === "Fresher"
          ? "Fresher"
          : duration >= 45
            ? "3+ Years"
            : "1-2 Years";
      const difficulty =
        type === "Technical"
          ? "Advanced"
          : type === "Behavioral"
            ? "Intermediate"
            : "Intermediate";
      const totalQuestions = Math.max(3, Math.ceil(duration / 10));

      const interview = await startInterview(auth.token, {
        departmentId,
        roleName: role,
        experienceLevel,
        difficulty,
        interviewType: type,
        language,
        duration,
        totalQuestions,
      });
      setActiveInterview(interview);
      setInterviewStage("intro");
      setAnswer("");
      voiceAnswerRef.current = "";
      voiceBaseAnswerRef.current = "";

      const intro =
        language === "Hindi"
          ? `नमस्ते ${firstName}। मेरा स्वागत है। मैं आपका AI इंटरव्यूअर हूँ। आज हम ${role} पद के लिए आपका साक्षात्कार शुरू करेंगे। आराम से बैठिए, स्पष्ट बोलिए, और अपना परिचय देने के लिए तैयार हो जाइए।`
          : `Hello ${firstName}. Welcome. I am your AI interviewer, and today we will begin your ${role} interview. Please relax, speak clearly, and get ready to introduce yourself.`;

      speakText(intro, async () => {
        try {
          await new Promise((resolve) => setTimeout(resolve, 900));
          const question = await getNextInterviewQuestion(auth.token, interview._id);
          setCurrentQuestion(question);
          setInterviewStage("question");
        } catch (error) {
          setInterviewError(error.message || "Could not generate the first question");
        }
      });
    } catch (error) {
      setInterviewError(error.message || "Could not start the AI interview");
    } finally {
      setStarting(false);
    }
  };

  const handleNextQuestion = async (submittedAnswer) => {
    const normalizedAnswer =
      typeof submittedAnswer === "string" ? submittedAnswer.trim() : answer.trim();

    if (!normalizedAnswer) {
      setInterviewError("Please write or speak your answer before continuing.");
      return;
    }

    setAnswerLoading(true);
    setInterviewError("");
    try {
      await saveInterviewAnswer(auth.token, activeInterview._id, currentQuestion.questionId, normalizedAnswer);
      voiceAnswerRef.current = "";
      voiceBaseAnswerRef.current = "";
      autoSubmitLockRef.current = false;

      if (currentQuestion.questionNumber >= currentQuestion.totalQuestions) {
        await endInterview(auth.token, activeInterview._id);
        setActiveInterview(null);
        setCurrentQuestion(null);
        setInterviewStage("setup");
        setAnswer("");
        setInterviewError("");
      } else {
        const question = await getNextInterviewQuestion(auth.token, activeInterview._id);
        setCurrentQuestion(question);
        setAnswer("");
      }
    } catch (error) {
      autoSubmitLockRef.current = false;
      setInterviewError(error.message || "Could not continue the interview");
    } finally {
      setAnswerLoading(false);
    }
  };

  nextQuestionHandlerRef.current = handleNextQuestion;

  const handleFinishInterview = async () => {
    setFinishing(true);
    setInterviewError("");
    try {
      await endInterview(auth.token, activeInterview._id);
      setActiveInterview(null);
      setCurrentQuestion(null);
      setInterviewStage("setup");
      setAnswer("");
    } catch (error) {
      setInterviewError(error.message || "Could not finish the interview");
    } finally {
      setFinishing(false);
    }
  };

  return (
    <div className="min-vh-100" style={{ background: "#f8eded" }}>
      <nav className="navbar bg-dark navbar-dark px-3 px-md-5">
        <a href="/" className="navbar-brand fw-bold fs-4">Vokentra</a>
        <button className="btn btn-outline-light btn-sm rounded-pill px-3" onClick={onBack}>
          Go to profile
        </button>
      </nav>

      <div className="container py-4 py-md-5">
        {/* Heading */}
        <div className="mb-4">
          <span className="badge rounded-pill text-bg-primary px-3 py-2 mb-3">Mock interview</span>
          <h1 className="display-6 fw-bold">Hi {firstName}, let's get you ready.</h1>
          <p className="text-secondary fs-5 mb-0">
            Set up your interview, check your camera and mic, and start when you feel ready.
          </p>
        </div>

        {activeInterview && interviewStage === "intro" ? (
          <div className="row g-4">
            <div className="col-lg-8">
              <div className="card border-0 rounded-4 shadow-sm p-4 p-md-5 text-center">
                <span className="badge rounded-pill text-bg-primary px-3 py-2 mb-3">
                  {language === "Hindi" ? "AI इंटरव्यूअर" : "AI Interviewer"}
                </span>
                <h2 className="h3 fw-bold">
                  {language === "Hindi" ? "परिचय दिया जा रहा है…" : "Starting the introduction…"}
                </h2>
                <p className="text-secondary mb-0">
                  {language === "Hindi"
                    ? "परिचय पूरा होने के बाद पहला प्रश्न आएगा."
                    : "The first question will begin after the introduction."}
                </p>
              </div>
            </div>
            <div className="col-lg-4">
              <div className="card border-0 rounded-4 shadow-sm p-3">
                <h2 className="h6 fw-bold mb-3">{language === "Hindi" ? "आपका कैमरा" : "Your camera"}</h2>
                <div className="ratio ratio-16x9 rounded-4 overflow-hidden bg-dark">
                  <video ref={videoRef} autoPlay muted playsInline style={{ objectFit: "cover", transform: "scaleX(-1)" }} />
                </div>
              </div>
            </div>
          </div>
        ) : activeInterview && currentQuestion ? (
          <div className="row g-4">
            <div className="col-lg-8">
              <div className="card border-0 rounded-4 shadow-sm p-4 p-md-5">
                <div className="d-flex justify-content-between align-items-center gap-3 mb-4">
                  <span className="badge rounded-pill text-bg-primary px-3 py-2">
                    Question {currentQuestion.questionNumber} of {currentQuestion.totalQuestions}
                  </span>
                  <button
                    type="button"
                    className="btn btn-outline-danger btn-sm rounded-pill"
                    onClick={handleFinishInterview}
                    disabled={finishing}
                  >
                    {finishing ? "Ending…" : "End interview"}
                  </button>
                </div>

                <h2 className="h3 fw-bold mb-4">{currentQuestion.question}</h2>

                {currentQuestion.options?.length > 0 && (
                  <fieldset className="mb-4">
                    <legend className="form-label fw-semibold">
                      {language === "Hindi" ? "सही विकल्प चुनें" : "Choose the correct option"}
                    </legend>
                    <div className="d-grid gap-2">
                      {currentQuestion.options.map((option, index) => (
                        <label
                          className={`btn btn-outline-dark rounded-4 text-start ${answer === option ? "active" : ""}`}
                          key={`${option}-${index}`}
                        >
                          <input
                            type="radio"
                            className="me-2"
                            name="objective-answer"
                            checked={answer === option}
                            onChange={() => {
                              setAnswer(option);
                              handleNextQuestion(option);
                            }}
                          />
                          {option}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                )}

                {interviewError && (
                  <div className="alert alert-danger rounded-4" role="alert">{interviewError}</div>
                )}

                <div className="d-flex flex-wrap gap-2 mb-3">
                  <button
                    type="button"
                    className="btn btn-outline-primary rounded-pill"
                    onClick={replayQuestion}
                    disabled={!voiceSupported || isSpeaking}
                  >
                    {isSpeaking
                      ? (language === "Hindi" ? "AI बोल रहा है…" : "AI is speaking…")
                      : (language === "Hindi" ? "प्रश्न फिर सुनें" : "Replay question")}
                  </button>
                  {currentQuestion.options?.length === 0 && (
                    <button
                      type="button"
                      className={`btn rounded-pill ${isListening ? "btn-danger" : "btn-outline-dark"}`}
                      onClick={toggleVoiceAnswer}
                    >
                      {isListening
                        ? (language === "Hindi" ? " सुनना बंद करें" : "Stop listening")
                        : (language === "Hindi" ? "माइक से जवाब दें" : "Answer with mic")}
                    </button>
                  )}
                </div>

                {currentQuestion.options?.length === 0 && (
                  <>
                    <label htmlFor="interview-answer" className="form-label fw-semibold">
                      {language === "Hindi" ? "आपका जवाब" : "Your answer"}
                    </label>
                    <textarea
                      id="interview-answer"
                      className="form-control rounded-4 mb-3"
                      rows="7"
                      value={answer}
                      onChange={(event) => setAnswer(event.target.value)}
                      placeholder={language === "Hindi" ? "अपना जवाब लिखें..." : "Type your answer here..."}
                    />
                  </>
                )}

                <button
                  type="button"
                  className="btn btn-primary btn-lg rounded-pill fw-bold px-4"
                  onClick={handleNextQuestion}
                  disabled={answerLoading}
                >
                  {answerLoading
                    ? "Saving…"
                    : currentQuestion.questionNumber >= currentQuestion.totalQuestions
                      ? "Submit final answer"
                      : "Save answer & next question"}
                </button>
              </div>
            </div>
            <div className="col-lg-4">
              <div className="card border-0 rounded-4 shadow-sm p-3">
                <h2 className="h6 fw-bold mb-3">{language === "Hindi" ? "आपका कैमरा" : "Your camera"}</h2>
                <div className="ratio ratio-16x9 rounded-4 overflow-hidden bg-dark mb-3">
                  <video ref={videoRef} autoPlay muted playsInline style={{ objectFit: "cover", transform: "scaleX(-1)" }} />
                </div>
                <div className="d-flex justify-content-between small fw-semibold">
                  <span>{isListening
                    ? (language === "Hindi" ? "सुन रहा है…" : "Listening…")
                    : (language === "Hindi" ? "कैमरा चालू" : "Camera live")}</span>
                  <span className={level > 8 ? "text-success" : "text-secondary"}>{level > 8 ? "Mic active" : "Mic ready"}</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
        <div className="row g-4">
          {/* LEFT: setup */}
          <div className="col-lg-7">
            <div className="card border-0 rounded-4 shadow-sm p-4 mb-4">
              <h2 className="h5 fw-bold mb-3">1. Set up your interview</h2>

              <div className="mb-4">
                <label htmlFor="department" className="form-label fw-semibold">Interview department</label>
                <select
                  id="department"
                  className="form-select form-select-lg rounded-4"
                  value={departmentId}
                  onChange={(event) => {
                    const nextDepartmentId = event.target.value;
                    setDepartmentId(nextDepartmentId);
                    const nextDepartment = departments.find((department) => department._id === nextDepartmentId);
                    const firstRole = nextDepartment?.roles.find((item) => item.isActive);
                    setRole(firstRole?.roleName || "");
                  }}
                  disabled={departmentLoading || departments.length === 0}
                >
                  <option value="">Select a department</option>
                  {departments.map((department) => (
                    <option key={department._id} value={department._id}>
                      {department.departmentName}
                    </option>
                  ))}
                </select>
                {departmentError && <div className="form-text text-danger">{departmentError}</div>}
              </div>

              <div className="mb-4">
                <label htmlFor="role" className="form-label fw-semibold">Role you're applying for</label>
                <select
                  id="role"
                  className="form-select form-select-lg rounded-4"
                  value={role}
                  onChange={(event) => setRole(event.target.value)}
                  disabled={!departmentId}
                >
                  {roles.map((roleName) => <option key={roleName}>{roleName}</option>)}
                </select>
              </div>

              <fieldset className="mb-4">
                <legend className="form-label fw-semibold fs-6">Interview type</legend>
                <div className="row g-2">
                  {types.map((t) => (
                    <div className="col-12 col-sm-4" key={t.id}>
                      <input
                        type="radio" className="btn-check" name="type" id={`type-${t.id}`}
                        checked={type === t.id} onChange={() => setType(t.id)}
                      />
                      <label
                        htmlFor={`type-${t.id}`}
                        className="btn btn-outline-dark w-100 h-100 text-start rounded-4 p-3"
                      >
                        <span className="d-block fw-bold">{t.title}</span>
                        <small className="d-block opacity-75">{t.text}</small>
                      </label>
                    </div>
                  ))}
                </div>
              </fieldset>

              <div className="row g-3">
                <div className="col-sm-6">
                  <span className="form-label fw-semibold d-block" id="dur">Duration</span>
                  <div className="btn-group w-100" role="group" aria-labelledby="dur">
                    {durations.map((d) => (
                      <button
                        key={d} type="button"
                        className={"btn " + (duration === d ? "btn-dark" : "btn-outline-dark")}
                        aria-pressed={duration === d}
                        onClick={() => setDuration(d)}
                      >
                        {d} min
                      </button>
                    ))}
                  </div>
                </div>
                <div className="col-sm-6">
                  <span className="form-label fw-semibold d-block" id="lng">Interview language</span>
                  <div className="btn-group w-100" role="group" aria-labelledby="lng">
                    {["English", "Hindi"].map((l) => (
                      <button
                        key={l} type="button"
                        className={"btn " + (language === l ? "btn-dark" : "btn-outline-dark")}
                        aria-pressed={language === l}
                        onClick={() => setLanguage(l)}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* How it works */}
            <div className="card border-0 rounded-4 shadow-sm p-4">
              <h2 className="h5 fw-bold mb-3">What to expect</h2>
              <div className="row g-3">
                {steps.map((s, i) => (
                  <div className="col-md-4" key={s.title}>
                    <div className="d-flex align-items-center gap-2 mb-2">
                      <span className="badge rounded-circle text-bg-primary d-inline-flex align-items-center justify-content-center" style={{ width: 28, height: 28 }}>
                        {i + 1}
                      </span>
                      <h3 className="h6 fw-bold mb-0">{s.title}</h3>
                    </div>
                    <p className="small text-secondary mb-0">{s.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT: device check + start */}
          <div className="col-lg-5">
            <div className="card border-0 rounded-4 shadow-sm p-4 mb-4">
              <h2 className="h5 fw-bold mb-3">2. Check camera and mic</h2>

              <div className="ratio ratio-16x9 rounded-4 overflow-hidden bg-dark mb-3">
                <video
                  ref={videoRef} autoPlay muted playsInline
                  className={camStatus === "ready" ? "" : "d-none"}
                  style={{ objectFit: "cover", transform: "scaleX(-1)" }}
                />
                {camStatus !== "ready" && (
                  <div className="d-flex flex-column align-items-center justify-content-center text-white text-center p-3">
                    {camStatus === "loading" && (
                      <>
                        <div className="spinner-border mb-2" role="status" />
                        <span>Waiting for permission…</span>
                      </>
                    )}
                    {camStatus === "idle" && <span className="opacity-75">Your camera preview will show here</span>}
                    {camStatus === "denied" && (
                      <span>
                        Camera or mic is blocked. Allow access in your browser's address bar and try again.
                      </span>
                    )}
                  </div>
                )}
              </div>

              {camStatus !== "ready" ? (
                <button className="btn btn-primary rounded-pill fw-bold" onClick={enableDevices} disabled={camStatus === "loading"}>
                  {camStatus === "denied" ? "Try again" : "Enable camera and mic"}
                </button>
              ) : (
                <>
                  <div className="d-flex justify-content-between small fw-semibold mb-1">
                    <span>Microphone level</span>
                    <span className={level > 8 ? "text-success" : "text-secondary"}>
                      {level > 8 ? "Hearing you" : "Say something…"}
                    </span>
                  </div>
                  <div className="progress mb-2" role="progressbar" aria-label="Microphone level" aria-valuenow={level} aria-valuemin="0" aria-valuemax="100" style={{ height: 10 }}>
                    <div className="progress-bar bg-success" style={{ width: `${level}%` }} />
                  </div>
                  <div className="d-flex gap-2 flex-wrap mt-2">
                    <span className="badge rounded-pill text-bg-success px-3 py-2">Camera ready</span>
                    <span className="badge rounded-pill text-bg-success px-3 py-2">Mic ready</span>
                  </div>
                </>
              )}
            </div>

            <div className="card border-0 rounded-4 shadow-sm p-4">
              <h2 className="h5 fw-bold mb-3">3. Ready?</h2>

              <ul className="list-unstyled small text-secondary mb-3">
                <li className="mb-1">• Sit in a quiet place with good light on your face.</li>
                <li className="mb-1">• Use headphones if you can.</li>
                <li>• Look at the camera while you answer.</li>
              </ul>

              <div className="bg-light rounded-4 p-3 mb-3 small">
                <strong>{role}</strong> · {type} · {duration} min · {language}
              </div>

              <div className="form-check mb-3">
                <input
                  className="form-check-input" type="checkbox" id="agree"
                  checked={agree} onChange={(e) => setAgree(e.target.checked)}
                />
                <label className="form-check-label small" htmlFor="agree">
                  I agree that this interview will be recorded so Vokentra can score it and show me feedback.
                </label>
              </div>

              <button
                className="btn btn-primary btn-lg rounded-pill fw-bold w-100"
                disabled={!canStart}
                onClick={handleStart}
              >
                {starting ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                    Starting…
                  </>
                ) : (
                  "Start interview"
                )}
              </button>
              {!canStart && !starting && (
                <p className="small text-secondary text-center mt-2 mb-0">
                  {camStatus !== "ready" ? "Enable your camera and mic to continue." : "Tick the checkbox to continue."}
                </p>
              )}
              {interviewError && (
                <div className="alert alert-danger rounded-4 mt-3 mb-0" role="alert">{interviewError}</div>
              )}
            </div>
          </div>
        </div>
        )}
      </div>
    </div>
  );
}