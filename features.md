# MedAI — Practical Features Roadmap (Zero Paid APIs Required)

This document lists practical, high-impact features designed specifically around MedAI's current stack (**React + Express + MongoDB + Python scikit-learn SVC + Gemini Free-Tier API**) that work reliably without paid third-party subscriptions.

---

## 1. Real Clinical & AI Improvements (Zero-Cost / Free-Tier Friendly)
1. **Top-3 Differential Diagnoses + Real Confidence Spread**
   - Update `predict_bridge.py` to call `model.predict_proba` (or `decision_function` softmax) instead of returning a static percentage. Show the top 3 matching conditions with symptom coverage count (e.g., *"3 of 4 selected symptoms strongly match"*).
2. **Saved Symptom Assessment History**
   - Persist `DiagnosticLog` documents in MongoDB (`userId`, `symptoms`, `predictedCondition`, `createdAt`) so patients can review past triage runs on their Dashboard and share them with doctors before consultations.
3. **MediBot Streaming + Vitals-Aware Triage Context**
   - Stream responses from `/api/ai/chat` via Server-Sent Events (SSE) using Gemini's `generateContentStream`, and attach a concise summary of the patient's latest logged vitals (BP, blood sugar, allergies/notes) so advice is personalized instead of generic.
4. **Rate-Limit Friendly AI Guardrails**
   - Cache frequent common medical Q&A answers in MongoDB/TTL cache and add a compact medical disclaimer + emergency red-flag detector (e.g., `chest_pain` + `breathlessness` immediately shows local emergency numbers without burning an API call).

## 2. Habit, Wellness & Gym Sync (No AI Tokens Needed)
5. **Cloud-Synced Habit Tracker (`MongoDB`)**
   - Move `HabitTracker` state out of browser `localStorage` (`wellness_habits`) into a `Habit` collection in MongoDB so streaks and heatmaps persist across phones/laptops.
6. **Custom Macro & Calorie Goal Editor + Weekly Trends**
   - Allow users to edit their daily calorie/protein/water targets directly in `Wellness` and inspect 7-day / 30-day calorie intake vs. calories burned charts via `/api/wellness/history`.
7. **Doctor-Assigned Recovery & Habit Prescriptions**
   - Let doctors attach 2–3 daily recovery habits (e.g., *"Check morning BP"*, *"30 min brisk walk"*, *"Low-sodium dinner"*) from `DoctorPatients` straight into the patient's `HabitTracker` and `Daily Planner`.

## 3. Real Doctor & Appointment Workflow
8. **Doctor Profile & Schedule Manager (`PUT /api/doctors/profile`)**
   - Build a Settings modal inside `DoctorDashboard` using the existing `PUT /api/doctors/profile` endpoint so doctors can customize their consultation fees (`₹`), clinic city, bio, and custom per-day `availableSlots`.
9. **Verification Queue & Document Review (Admin Role)**
   - Wire a lightweight Admin review view (`PUT /api/doctors/:id/approve` already exists in `server/routes/doctors.js`) where submitted registration numbers/NMC IDs are reviewed before removing the `Unverified / Demo Listing` badge, and unverified/spam entries can be removed server-side.
10. **Downloadable Digital Prescription & Consultation Summary (PDF)**
    - After a doctor clicks **Complete Session**, let them record diagnosis notes, medicines, and follow-up date on the `Appointment` document, and allow patients to download the prescription/summary PDF right from `Dashboard`.

## 4. Speed & Perceived Responsiveness
11. **Eager Landing Bundle + Route Hover Prefetching**
    - Keep `Home` out of `React.lazy` so initial page paint has zero loader flash, and trigger dynamic `import(...)` on nav-link hover (`onMouseEnter`) so route transitions feel instantaneous.
12. **Smart Reminder Notifications (Web Notifications / In-App Bell)**
    - Add a clean in-app notification center for upcoming appointments (`1 hour before`), pending doctor approvals, and medication/habit reminders using browser notifications or scheduled checks—no paid SMS/Twilio gateway required.
