# CHAPTER 4: SYSTEM ANALYSIS

## 4.0 THE ROLE OF SYSTEM ANALYSIS
System analysis is a pivotal phase in the Software Development Life Cycle (SDLC) that involves deeply dissecting an existing operational workflow, identifying its inherent weaknesses and vulnerabilities, defining the exact structural requirements necessary for modernization, and ultimately proposing an optimized digital solution. 

For the MEDAI+ platform, the analytical phase was deeply rooted in evaluating the systemic limitations of traditional, localized healthcare support frameworks. It fundamentally explored why patients struggle to access fast, reliable preliminary medical advice and analyzed how the implementation of a scalable, hybrid artificial intelligence architecture could mitigate these persistent operational issues.

## 4.1 IN-DEPTH STUDY OF THE EXISTING MACRO-SYSTEM
The current baseline healthcare support ecosystem is overwhelmingly reliant on physical hospital visits, manual telephonic appointment bookings, and delayed, centralized consultation processes. While institutional healthcare provides the highest degree of medical accuracy, it is extremely inefficient at the entry level.

In the contemporary system:
- Patients experiencing mild symptoms often have to endure lengthy physical waiting rooms merely to be told to rest or take common over-the-counter medicine.
- Alternatively, when users turn to general internet search engines (e.g., Google or WebMD) for symptom checking, the algorithms often exaggerate the severity of symptoms, leading to extreme user anxiety (often termed "cyberchondria").
- The administrative infrastructure required for doctors to manage, reschedule, and verify daily physical appointments involves massive manual overhead, typically requiring a dedicated staff member merely to handle logistics.

```mermaid
flowchart TD
    A[Patient Unwell] --> B[Travel to Hospital]
    B --> C[Waiting Room Delay]
    C --> D[Physical Consultation]
    D --> E[Manual Prescription & Billing]
    
    style A fill:#f9f,stroke:#333,stroke-width:2px
    style C fill:#ff9999,stroke:#333,stroke-width:2px
```
<p align="center"><b>Fig 4.1 Existing Healthcare Workflow</b></p>

## 4.2 CRITICAL WEAKNESSES OF THE CURRENT SYSTEM
Through structured analysis, the major problems and systemic weaknesses identified in the baseline operational system were categorized as follows:
- **Massive Access Latency**: Patients face extreme delays when scheduling even basic consultations due to the lack of digitized filtering.
- **Dependency on High-Friction Physical Visits**: Commuting to a clinic for preliminary triage is highly inefficient regarding both time and monetary cost.
- **Absence of Personalized Disease Prediction algorithms**: Generic web searches do not factor in a patient's historical metrics or specific symptom combinations algorithmically; they simply return keyword-matched articles.
- **Fragmented Wellness Tracking**: Individuals who wish to track their biometric data (like BMI changes over six months) often have to use separate, disjointed applications that do not communicate with their primary healthcare provider.
- **Critical Data Privacy Concerns in Cloud AI**: While AI symptom checkers exist globally, the vast majority send the user's highly sensitive, unencrypted medical data to centralized corporate cloud servers, risking severe data breaches.
- **Asymmetrical Doctor-Patient Workflow**: There is no unified, bidirectional digital interface that simultaneously handles the patient's analytical needs and the doctor's logistical scheduling requirements.

## 4.3 REQUIREMENT ENGINEERING OF THE NEW SYSTEM
Based on the systemic failures identified, the proposed MEDAI+ system was engineered to fulfill a rigid set of structural requirements. These are bifurcated into Functional (what the system definitively must do) and Non-Functional (how the system must behave) requirements.

### 4.3.1 Exhaustive Functional Requirements
- **Cryptographic Authentication Protocol**: The system must allow users and doctors to register and authenticate via secure, encrypted pathways.
- **Algorithmic Symptom Processing**: The interface must accept text arrays of symptoms and successfully map them to an underlying Python ML script to return an array of predictive probabilities.
- **Conversational Medical Intelligence**: A continuous chat context window must be established allowing the user to converse dynamically with a localized AI.
- **Booking Matrix Interface**: A calendrical interface must logically allow a patient to select a temporal slot that automatically renders as 'unavailable' to subsequent users.
- **Biometric Storage and Visualization**: The system must accept physical data points (weight, height, systolic pressure) and render them into interactive timeline graphics.
- **Dual-Dashboard Rendering**: The backend must definitively route a user with a "Patient Role" to the Patient Portal and a user with a "Doctor Role" exclusively to the professional management view.

### 4.3.2 Strict Non-Functional Requirements
- **High-Grade Security**: Passwords cannot be stored as plaintext; they must be cryptographically hashed using libraries like `bcryptjs` before entering the MongoDB cluster. Authentication persistence must rely on HttpOnly cookies or localized JWTs.
- **Scalability under Load**: The backend Node.js architecture must utilize non-blocking I/O concepts to ensure that if 100 users hit the prediction endpoint simultaneously, the server thread pool does not stall.
- **Performant UI Latency**: The initial DOM (Document Object Model) load time must be under 1.5 seconds, optimized through Vite's module bundling.
- **Responsive Usability**: The frontend Tailwind CSS structures must be totally fluid, acting responsively across 1080p monitors, standard tablets, and 400px wide mobile screens.
- **Data Privacy via Localization**: Conversational history processed by the Ollama engine is strictly prohibited from leaving the local host network.

| Requirement Type | Description | Priority |
| :--- | :--- | :---: |
| **Functional** | Cryptographic Authentication Protocol | High |
| **Functional** | Algorithmic Symptom Processing | High |
| **Functional** | Conversational Medical Intelligence | Medium |
| **Functional** | Booking Matrix Interface | High |
| **Non-Functional** | Performant UI Latency (< 1.5s) | High |
| **Non-Functional** | Responsive Usability | Medium |
| **Non-Functional** | Data Privacy via Localization | High |
<p align="center"><b>Table 4.1 Functional and Non-Functional Requirements</b></p>

## 4.4 COMPREHENSIVE FEASIBILITY ANALYSIS
The feasibility study is the empirical gatekeeper determining whether a proposed system is practically, economically, and operationally viable for development within the constrained internship window.

### 4.4.1 Organizational and Operational Feasibility
*Does the system contribute to the overall objectives of the organization?*
Yes. The MEDAI+ project directly aligns with LinkVerse Labs Pvt. Ltd.’s core mission of engineering cutting-edge, intelligence-first software solutions. By integrating local AI runtimes and robust React-Node architectures, the project acts as a functional testament to the firm's product development capabilities. Operationally, the application is intuitive by design; a standard user familiar with general web interfaces requires virtually zero learning curve to operate the dashboards, making market adoption operationally highly feasible.

### 4.4.2 Technical and Economic Feasibility
*Can the system be implemented using current technology and within the given cost and schedule?*
Absolutely. From a technical standpoint, the MERN stack is specifically designed to handle dynamic document-based schema updates natively. Connecting Python ML models via Node.js local subprocess execution is an established technological pipeline.
Economically, the project boasts massive feasibility. By utilizing open-source libraries (React, Tailwind), free-tier cloud clusters (MongoDB Atlas 512MB free tier is ample for text data), and leveraging hardware already possessed during the internship, the prototyping cost was essentially zero. The 12-week schedule provided sufficient buffer time for iterative frontend design and backend AI pipeline orchestration.

### 4.4.3 Systemic Integration Feasibility
*Can the system be integrated with other existing systems?*
Yes. Because the entire backend operates via structured RESTful API endpoints exchanging data in universal JSON formats, the MEDAI+ logic is entirely decoupled from the frontend React view. This means that in the future, if a local hospital wishes to integrate these endpoints into their proprietary legacy software, or if an Android application needs to be built natively, they can simply ping the same Express.js routes without requiring total systemic reconstruction.

## 4.5 PROPOSED SYSTEM ARCHITECTURE ACTIVITIES
The internal biological workflow of the proposed system generally follows a strictly authorized pipeline:
**(1)** User access is validated &harr; JWT is generated and stored globally via Zustand.
**(2)** The React DOM mounts the specific module the user requests (e.g., The Wellness Chart or Chatbot).
**(3)** User injects data (e.g., types a complex array of symptoms or uploads an image for food analysis).
**(4)** The Node API router acts as a traffic controller.
**(5)** If required, the backend triggers the Intelligence Layer (Python ML model via child process, Ollama instance, or Gemini API fetch).
**(6)** The JSON response is relayed back to the Node server.
**(7)** Data is persisted to the MongoDB cluster.
**(8)** Final output is rendered via Framer Motion animations to the end-user GUI.

```mermaid
flowchart TD
    A[User / Frontend] -->|Auth Token| B[API Gateway / Node.js]
    B --> C{Endpoint Router}
    C -->|View Data| D[MongoDB]
    C -->|Symptom Analysis| E[Python ML Controller]
    C -->|AI Chat| F[Ollama / Gemini]
    E --> B
    F --> B
    D --> B
    B -->|JSON Response| A
```
<p align="center"><b>Fig 4.2 Proposed System Workflow</b></p>
