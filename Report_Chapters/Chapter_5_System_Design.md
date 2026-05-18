# CHAPTER 5: SYSTEM DESIGN

## 5.0 THE ARCHITECTURE OF SYSTEM DESIGN
The System Design phase translates the theoretical requirements gathered during System Analysis into an actionable architectural blueprint. It defines the absolute structure, data routing protocols, database configurations, and logical workflow of the proposed system.
For the MEDAI+ platform, the design explicitly averts monolithic application structures. Instead, it employs a highly modular, decoupled architecture that isolates the graphical user interface from the heavy algorithmic lifting, ensuring system scalability and resilience against latency.

## 5.1 THE MULTI-LAYER HYBRID METHODOLOGY
The MEDAI+ platform technically adheres to a **Four-Tier Hybrid Modular Architecture**. This multi-layer design was implemented to accommodate the heavy integration of the artificial intelligence logic without stalling the standard asynchronous operations of the Node.js server. 

The architecture is subdivided into the following integrated tiers:

**1. Presentation Tier (Frontend Interactivity)**
This is the client-side dominion. Handled entirely by React 19 and Vite, styled via Tailwind CSS 4, and globally managed by Zustand. It is strictly responsible for rendering the “Medical Elite” premium user interface, capturing user inputs safely, and displaying JSON responses elegantly through interactive DOM updates and Framer Motion micro-animations.

**2. Application Tier (Backend Logic Controller)**
This acts as the command center. Developed utilizing the Node.js runtime and the Express.js routing framework. It handles all HTTP/HTTPS requests (GET, POST, PUT, DELETE), manages the cryptographic JWT verification cycles, and governs the routing logic. The application tier acts as the exclusive gateway; the frontend never directly interacts with the database or the AI engines. 

**3. The Hybrid Intelligence Tier (AI / ML Operations)**
This unique module physically separates MEDAI+ from standard CRUD web applications. It serves as an isolated logic processing center containing three distinct sub-architectures:
- *The Algorithmic Classifier:* A Python-based machine learning pipeline utilizing Scikit-Learn libraries (e.g., Support Vector Machines) specifically designed to ingest vectors mapped to medical symptoms to output probabilistic disease classifications.
- *The Localized Privacy Engine:* Native integration with the Ollama local runtime instance, allowing the execution of quantized Large Language Models (LLMs) securely isolated from the public internet. This guarantees that private health queries remain absolutely confidential.
- *The Multimodal Cloud Matrix:* Sourced outward to Google’s Gemini 2.0 Flash API to manage complex, non-sensitive tasks such as parsing OCR and structural data from images uploaded into the Food Product Analyzer.

**4. Data Persistence Tier (The Database Layer)**
The MongoDB NoSQL layer. Managed through the Mongoose Object Data Modeling (ODM) library, this dynamically scalable tier structurally houses all persistent digital histories.

```mermaid
graph TD
    subgraph Presentation Tier
        A[React & Vite UI]
    end
    subgraph Application Tier
        B[Node.js / Express API]
    end
    subgraph Hybrid Intelligence Tier
        C[Python ML Classifiers]
        D[Ollama Local LLM]
        E[Gemini API]
    end
    subgraph Data Persistence Tier
        F[(MongoDB / Mongoose)]
    end

    A <-->|HTTPS/JWT| B
    B <--> C
    B <--> D
    B <--> E
    B <--> F
```
<p align="center"><b>Fig 5.1 Four-Tier Hybrid Architecture of MEDAI+</b></p>

## 5.2 COMPREHENSIVE DATABASE DESIGN (DATA STRUCTURE)
Unlike traditional relational databases (like MySQL) which rely on rigid, tabular structures and complex SQL joins, MEDAI+ employs the NoSQL document-based methodology inherent to MongoDB. This is critical because healthcare data structures are inherently polymorphic (e.g., one patient might report 2 symptoms, another might report 15).

The major schematic collections defined via Mongoose models include:

### 5.2.1 The User Identity Collection
Responsible for unified platform access formatting.
- `user_id` {Type: ObjectId, Index: Primary Key}
- `name` {Type: String, Required, Trimmed}
- `email` {Type: String, Unique Index, Required}
- `password_hash` {Type: String, Required - BCrypt protected}
- `role` {Type: Enum ['patient', 'doctor', 'admin'], Default: 'patient'}
- `createdAt` {Type: Date, Default: Date.now()}

### 5.2.2 The Doctor Professional Collection
Separated logically to prevent cluttering the core user document.
- `doctor_id` {Type: ObjectId, Ref: 'User'}
- `specialization` {Type: String, Required}
- `availability_schedule` {Type: Array of Sub-documents [Day, StartTime, EndTime]}
- `contact_extension` {Type: String}

### 5.2.3 The Logistical Appointment Collection
Governs the core chronological booking engine.
- `appointment_id` {Type: ObjectId, Primary Key}
- `patient_id` {Type: ObjectId, Ref: 'User', Required}
- `doctor_id` {Type: ObjectId, Ref: 'User', Required}
- `reservation_date` {Type: Date, Required}
- `status` {Type: Enum ['pending', 'confirmed', 'completed', 'canceled']}

### 5.2.4 The Analytical Health Metrics Collection
Structures the biometric data required by the Recharts visualizations.
- `user_id` {Type: ObjectId, Ref: 'User'}
- `bmi_index` {Type: Number}
- `systolic_bp` {Type: Number}
- `diastolic_bp` {Type: Number}
- `glycemic_level` {Type: Number}
- `recording_timestamp` {Type: Date}

```mermaid
erDiagram
    USER ||--o{ APPOINTMENT : books
    DOCTOR ||--o{ APPOINTMENT : assigned_to
    USER ||--|| DOCTOR : can_be
    USER ||--o{ HEALTH_METRICS : records

    USER {
        ObjectId _id PK
        string name
        string email
        string password_hash
        string role
    }
    DOCTOR {
        ObjectId _id PK
        ObjectId user_id FK
        string specialization
    }
    APPOINTMENT {
        ObjectId _id PK
        ObjectId patient_id FK
        ObjectId doctor_id FK
        date reservation_date
        string status
    }
    HEALTH_METRICS {
        ObjectId _id PK
        ObjectId user_id FK
        float bmi_index
        float blood_pressure
    }
```
<p align="center"><b>Fig 5.2 Database ER Diagram</b></p>

## 5.3 INPUT / OUTPUT AND INTERFACE DESIGN RATIONALE
The interface design is arguably the most critical touchpoint for guaranteeing psychological adoption by the patient demographic. Highly clinical applications are often stark and anxiety-inducing. MEDAI+ employs a tailored interface psychology. 

### 5.3.1 Input Design Mechanics
Inputs are structurally sanitized to prevent injection attacks before they ever hit the REST parameters.
- **Dynamic Login & Registration**: Clean, floating-label input forms requiring complex password validation logic dynamically checked via React hooks before the HTTP POST is even fired.
- **Symptom Formulation Input**: An intuitive tag-based input mechanism rather than a massive scrolling list, allowing users to type and "pillify" symptoms for clearer visual confirmation.
- **The Conversational Interface**: A floating chat-bubble DOM structure resembling modern messaging applications to lower the barrier to entry when requesting AI assistance.

### 5.3.2 Output Design Aesthetics
- **Graphical Dashboard Diagnostics**: Outputs regarding the user's BMI or Blood Sugar are never merely numerical. They are routed into structured React contexts and plotted iteratively via Recharts to demonstrate temporal health vectors clearly.
- **Prediction Results Layout**: Machine learning probabilities are returned with clear visual demarcations (e.g., using Tailwind CSS gradient text formatting) to highlight primary predictions over secondary possibilities. 

<br>
<p align="center">
  <img src="https://via.placeholder.com/600x350.png?text=Login+Page+Screenshot" alt="Login Page">
</p>
<p align="center"><b>Fig 5.3 Login Page</b></p>

<p align="center">
  <img src="https://via.placeholder.com/600x350.png?text=Patient+Dashboard+Screenshot" alt="Patient Dashboard">
</p>
<p align="center"><b>Fig 5.4 Patient Dashboard</b></p>

*<div style="page-break-after: always;"></div>*

<p align="center">
  <img src="https://via.placeholder.com/600x350.png?text=Prediction+Module+Screenshot" alt="Prediction Module">
</p>
<p align="center"><b>Fig 5.5 Prediction Module</b></p>

<p align="center">
  <img src="https://via.placeholder.com/600x350.png?text=Chatbot+Interface+Screenshot" alt="Chatbot Interface">
</p>
<p align="center"><b>Fig 5.6 Chatbot Interface</b></p>

## 5.4 STRUCTURAL SECURITY AND ACCESS CONTROL PROTOCOLS
To comply with standard electronic health record safety guidelines implicitly, structural security was heavily prioritized during the system logic design.

**The JWT Auth Pipeline:**
1. A user inputs raw plaintext credentials at the React view.
2. The Node.js controller receives the string and invokes the `bcrypt.compare` method against the deeply hashed string residing in MongoDB.
3. If validated, the backend generates a mathematically signed JSON Web Token (JWT) encoding the exact access `role` of the user.
4. The client browser stores this cryptographically secure token locally. 
5. For every subsequent request (like booking an appointment), navigating the secure middleware verifies the signature. If a 'patient' token attempts to hit an API route defined as `router.get('/schedule', verifyToken, requireDoctorRole)`, the server automatically rejects the request with a `403 Forbidden` status code, completely neutralizing unauthorized internal navigation.
