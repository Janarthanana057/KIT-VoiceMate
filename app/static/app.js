// TEXT-TO-SPEECH: Speak answers slowly
function speakAnswer(text) {
    if (!("speechSynthesis" in window)) {
        console.log("Speech synthesis is not supported.");
        return;
    }

    window.speechSynthesis.cancel();

    const cleanText = String(text)
        .replace(/\|/g, " ")
        .replace(/[-*_#`]/g, "")
        .replace(/\n+/g, ". ")
        .replace(/\s+/g, " ")
        .trim();

    const speech = new SpeechSynthesisUtterance(cleanText);

    speech.lang = "en-IN";
    speech.rate = 0.75;
    speech.pitch = 1.0;
    speech.volume = 1.0;

    window.speechSynthesis.speak(speech);
}

async function loadPublic() {
  const collegeBox = document.querySelector("#college");
  const courseBox = document.querySelector("#course-list");

  try {
    const [c, courses] = await Promise.all([
      fetch("/api/college"),
      fetch("/api/courses")
    ]);

    if (!c.ok || !courses.ok) {
      throw new Error("Could not load college information.");
    }

    const college = await c.json();
    const list = await courses.json();

    collegeBox.innerHTML = `
      <h3>${college.name}</h3>
      <p>${college.tagline}</p>
      <p>${college.description}</p>
    `;

    courseBox.innerHTML = list.map(x => `
      <div>
        <h4>${x.name}</h4>
        <p>${x.department} · Minimum 12th marks: ${x.min_12th_percent}%</p>
        <p>Annual fee: ₹${Number(x.annual_fee).toLocaleString("en-IN")}</p>
        <p>Available seats: ${x.seats}</p>
      </div>
    `).join("");

  } catch (e) {
    collegeBox.textContent = e.message;
    courseBox.textContent = e.message;
  }
}

// PUBLIC AI CHAT
async function sendMessage() {
  const input = document.querySelector("#chat-input");
  const chatBox = document.querySelector("#chat-messages");
  const sendButton = document.querySelector("#send-chat");

  const question = input.value.trim();

  if (!question) return;

  chatBox.innerHTML += `
    <div class="user-message">
      <strong>You:</strong> ${escapeHTML(question)}
    </div>
  `;

  input.value = "";
  sendButton.disabled = true;

  const loading = document.createElement("p");
  loading.textContent = "KIT VoiceMate is thinking...";
  chatBox.appendChild(loading);

  try {
    const response = await fetch("/api/public/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question })
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.detail || "AI service unavailable.");
    }

    speakAnswer(data.answer);

    loading.remove();

    const answer = document.createElement("div");
    answer.className = "bot-message";
    answer.innerHTML = `<strong>KIT VoiceMate:</strong> ${escapeHTML(data.answer).replace(/\n/g, "<br>")}`;
    chatBox.appendChild(answer);

  } catch (error) {
    loading.textContent = `Error: ${error.message}`;
  } finally {
    sendButton.disabled = false;
    chatBox.scrollTop = chatBox.scrollHeight;
    input.focus();
  }
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

document.querySelector("#send-chat").addEventListener("click", sendMessage);

document.querySelector("#chat-input").addEventListener("keydown", event => {
  if (event.key === "Enter") sendMessage();
});


// STUDENT LOGIN + DASHBOARD
document.querySelector("#login").onclick = async () => {
    const out = document.querySelector("#private-result");
    const dashboard = document.querySelector("#student-dashboard");
    const profileBox = document.querySelector("#student-profile");
    const attendanceBox = document.querySelector("#student-attendance");
    const subjectBox = document.querySelector("#subject-attendance");

    out.textContent = "Logging in...";
    dashboard.hidden = true;

    try {
        const loginResponse = await fetch("/api/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                login_id: document.querySelector("#login-id").value.trim(),
                password: document.querySelector("#password").value
            })
        });

        const loginData = await loginResponse.json();

        if (!loginResponse.ok) {
            throw new Error(JSON.stringify(loginData.detail || loginData));
        }

        if (loginData.user.role === "teacher") {
            out.textContent = `Welcome ${loginData.user.full_name} (teacher).`;

            const teacherDashboard =
                document.querySelector("#teacher-dashboard");

            teacherDashboard.hidden = false;

            const studentDashboard =
                document.querySelector("#student-dashboard");

            studentDashboard.hidden = true;

            await loadTeacherRequests();
            return;
        }

        if (loginData.user.role !== "student") {
            out.textContent = "Unsupported user role.";
            return;
        }

        // Fetch profile and attendance
        const [
            profileResponse,
            attendanceResponse,
            subjectsResponse,
            timetableResponse,
            requestsResponse
        ] = await Promise.all([
            fetch("/api/me"),
            fetch("/api/attendance"),
            fetch("/api/subjects"),
            fetch("/api/timetable"),
            fetch("/api/requests")
        ]);

        if (
            !profileResponse.ok ||
            !attendanceResponse.ok ||
            !subjectsResponse.ok ||
            !timetableResponse.ok ||
            !requestsResponse.ok
        ) {
            throw new Error("Could not load student dashboard.");
        }
        const myRequests = await requestsResponse.json();
        const profile = await profileResponse.json();
        const attendance = await attendanceResponse.json();
        const subjects = await subjectsResponse.json();
        const timetable = await timetableResponse.json();

        const requestContainer = document.getElementById("student-requests");

        const requestList = Array.isArray(myRequests)
            ? myRequests
            : (myRequests.items || []);

        if (requestList.length === 0) {
            requestContainer.innerHTML = "<p>No previous requests found.</p>";
        } else {
            requestContainer.innerHTML = requestList.map(request => `
                <div class="panel">
                    <p><strong>Type:</strong> ${escapeHTML(request.type || "N/A")}</p>
                    <p><strong>From:</strong> ${escapeHTML(request.from_date || "N/A")}</p>
                    <p><strong>To:</strong> ${escapeHTML(request.to_date || "N/A")}</p>
                    <p><strong>Reason:</strong> ${escapeHTML(request.reason || "N/A")}</p>
                    <p><strong>Status:</strong> ${escapeHTML(request.status || "N/A")}</p>
                </div>
            `).join("");
        }
        // Student profile
        profileBox.innerHTML = `
            <p><strong>Name:</strong> ${escapeHTML(profile.full_name)}</p>
            <p><strong>Department:</strong> ${escapeHTML(profile.department || "N/A")}</p>
            <p><strong>Class:</strong> ${escapeHTML(profile.class_code || "N/A")}</p>
            <p><strong>Year:</strong> ${escapeHTML(String(profile.year_of_study || "N/A"))}</p>
        `;

        // Overall attendance
        attendanceBox.innerHTML = `
            <h2>${Number(attendance.overall_percentage)}%</h2>
            <p>${attendance.total_classes_attended} out of ${attendance.total_classes_held} classes attended</p>
            <div class="attendance-bar">
                <div style="width: ${Math.min(100, Math.max(0, Number(attendance.overall_percentage)))}%"></div>
            </div>
        `;

        // Subject-wise attendance
        subjectBox.innerHTML = (attendance.subjects || []).map(subject => `
            <div class="panel">
                <h4>${escapeHTML(subject.subject_name)} (${escapeHTML(subject.subject_code)})</h4>
                <p>Classes held: ${subject.classes_held}</p>
                <p>Classes attended: ${subject.classes_attended}</p>
                <p>Classes absent: ${subject.classes_absent}</p>
                <p>Attendance: <strong>${subject.percentage}%</strong></p>
                <div class="attendance-bar">
                    <div style="width: ${Math.min(100, Math.max(0, Number(subject.percentage)))}%"></div>
                </div>
            </div>
        `).join("");

        const subjectsBox = document.querySelector("#student-subjects");

        subjectsBox.innerHTML = subjects.map(subject => `
            <div class="panel">
                <h4>${escapeHTML(subject.name)}</h4>
                <p>Subject Code: ${escapeHTML(subject.code)}</p>
            </div>
        `).join("");

        out.textContent = `Welcome ${profile.full_name} (${profile.role}).`;
        dashboard.hidden = false;

        const timetableBox = document.querySelector("#student-timetable");

        const weekdays = {
            1: "Monday",
            2: "Tuesday",
            3: "Wednesday",
            4: "Thursday",
            5: "Friday"
        };

        timetableBox.innerHTML = Object.entries(weekdays).map(([day, dayName]) => {
            const classes = timetable
                .filter(item => item.weekday === Number(day))
                .sort((a, b) => a.period - b.period);

            return `
                <div class="panel">
                    <h4>${dayName}</h4>
                    ${
                        classes.length
                            ? classes.map(item => `
                                <p>
                                    <strong>Period ${item.period}:</strong>
                                    ${escapeHTML(item.subject_name)}
                                    (${escapeHTML(item.subject_code)})
                                    <br>
                                    <small>${item.start_time} - ${item.end_time}</small>
                                </p>
                            `).join("")
                            : "<p>No classes scheduled.</p>"
                    }
                </div>
            `;
        }).join("");

    } catch (error) {
        out.textContent = `Login failed: ${error.message}`;
    }
};


// VOICE INPUT USING MEDIARECORDER + GROQ WHISPER
const micButton = document.querySelector("#mic");
let mediaRecorder = null;
let audioChunks = [];

micButton.addEventListener("click", async () => {
  if (mediaRecorder && mediaRecorder.state === "recording") {
    mediaRecorder.stop();
    micButton.textContent = "Processing audio...";
    micButton.disabled = true;
    return;
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true
    });

    const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
      ? "audio/webm;codecs=opus"
      : "audio/webm";

    mediaRecorder = new MediaRecorder(stream, { mimeType });
    audioChunks = [];

    mediaRecorder.ondataavailable = event => {
      if (event.data.size > 0) {
        audioChunks.push(event.data);
      }
    };

    mediaRecorder.onstop = async () => {
      try {
        const audioBlob = new Blob(audioChunks, { type: mediaRecorder.mimeType });
        const formData = new FormData();

        const extension = audioBlob.type.includes("mp4") ? "mp4" : "webm";
        formData.append("audio", audioBlob, `recording.${extension}`);

        micButton.textContent = "Transcribing...";

        const response = await fetch("/api/public/transcribe", {
          method: "POST",
          body: formData
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.detail || "Transcription failed.");
        }

        document.querySelector("#chat-input").value = data.transcript;

        // Automatically send the recognized speech to the chatbot
        await sendMessage();

      } catch (error) {
        alert("Voice error: " + error.message);
      } finally {
        stream.getTracks().forEach(track => track.stop());
        micButton.disabled = false;
        micButton.textContent = "🎙️ Start recording";
      }
    };

    mediaRecorder.start();
    micButton.textContent = "⏹ Stop recording";

  } catch (error) {
    alert("Microphone access failed: " + error.message);
  }
});


// STUDENT LEAVE / ON-DUTY REQUEST

const requestType = document.querySelector("#request-type");
const eventField = document.querySelector("#event-field");

requestType.addEventListener("change", () => {
    eventField.hidden = requestType.value !== "on_duty";
});

document.querySelector("#request-form").addEventListener("submit", async (e) => {
    e.preventDefault();

    const message = document.querySelector("#request-message");
    message.textContent = "Submitting request...";

    const type = requestType.value;

    const payload = {
        type,
        from_date: document.querySelector("#from-date").value,
        to_date: document.querySelector("#to-date").value,
        reason: document.querySelector("#request-reason").value.trim(),
        half_day: false
    };

    if (payload.to_date < payload.from_date) {
        message.textContent = "To date cannot be before from date.";
        return;
    }

    if (type === "on_duty") {
        payload.event_name =
            document.querySelector("#event-name").value.trim();

        if (!payload.event_name) {
            message.textContent = "Please enter the event name.";
            return;
        }
    }

    try {
        const response = await fetch("/api/requests", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(JSON.stringify(data.detail || data));
        }

        message.textContent = "Request submitted successfully!";

        document.querySelector("#request-form").reset();
        eventField.hidden = true;

    } catch (error) {
        message.textContent = "Request failed: " + error.message;
    }
});
async function loadTeacherRequests() {
    const box = document.querySelector("#teacher-requests");

    box.textContent = "Loading requests...";

    try {
        const response = await fetch("/api/teacher/requests");

        const data = await response.json();

        if (!response.ok) {
            throw new Error(JSON.stringify(data.detail || data));
        }

        const requests = Array.isArray(data) ? data : data.items || [];

        if (requests.length === 0) {
            box.textContent = "No pending requests.";
            return;
        }

        box.innerHTML = requests.map(item => `
            <div class="panel">
                <h4>${escapeHTML(item.type || "Request")}</h4>
                <p>Request ID: ${item.id}</p>
                <p>Reason: ${escapeHTML(item.reason || "N/A")}</p>
                <p>From: ${escapeHTML(item.from_date || "N/A")}</p>
                <p>To: ${escapeHTML(item.to_date || "N/A")}</p>
                <button onclick="approveRequest(${Number(item.id)})">
                    Approve
                </button>
                <button onclick="rejectRequest(${Number(item.id)})">
                    Reject
                </button>
            </div>
        `).join("");

    } catch (error) {
        box.textContent = "Error loading requests: " + error.message;
    }
}


async function approveRequest(id) {
    const comment = prompt("Enter approval comment (optional):");
    if (comment === null) return;

    try {
        const response = await fetch(
            `/api/teacher/requests/${id}/approve`,
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ comment })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(JSON.stringify(data.detail || data));
        }

        alert("Request approved successfully!");
        await loadTeacherRequests();

    } catch (error) {
        alert("Approval failed: " + error.message);
    }
}

async function rejectRequest(id) {
    const reason = prompt("Enter rejection reason:");
    if (!reason || !reason.trim()) return;

    try {
        const response = await fetch(
            `/api/teacher/requests/${id}/reject`,
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ reason: reason.trim() })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(JSON.stringify(data.detail || data));
        }

        alert("Request rejected successfully!");
        await loadTeacherRequests();

    } catch (error) {
        alert("Rejection failed: " + error.message);
    }
}
