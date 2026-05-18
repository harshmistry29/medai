# FRONT MATTER

> **Instructions for the Student:**
> Copy this entire section into the beginning of your Word Document. Ensure it uses Roman Numerals (i, ii, iii...) at the bottom center of the pages. Format strictly with **Times New Roman, 12pt, 1.5 Line Spacing**.

---

<div style="text-align: center;">

**MEDAI+ : AI POWERED HEALTHCARE ASSISTANCE PLATFORM**
<br><br>
**A PROJECT REPORT**
<br><br>
Submitted by
<br><br>
**HARSH MISTRY**
<br>
**(220140107023)**
<br><br>
In partial fulfillment for the award of the degree of
<br><br>
**BACHELOR OF ENGINEERING**
<br>
in
<br>
**COMPUTER ENGINEERING**
<br><br>
**Government Engineering College Bharuch**
<br><br>
**Gujarat Technological University, Ahmedabad**
<br>
**April 2026**

</div>

---

<div style="page-break-after: always;"></div>

<div style="text-align: center;">

**GUJARAT TECHNOLOGICAL UNIVERSITY**
<br>
**CHANDKHEDA, AHMEDABAD**
<br><br>
**CERTIFICATE**

</div>

This is to certify that the project report submitted along with the project entitled **MEDAI+ : AI Powered Healthcare Assistance Platform** has been carried out by **Harsh Mistry (220140107023)** under my guidance in partial fulfillment for the degree of Bachelor of Engineering in Computer Engineering, 8th Semester of Gujarat Technological University, Ahmedabad during the academic year 2025-26.
<br><br><br><br>

--------------------------- &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; ---------------------------
**Prof. [Insert Guide Name]** &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; **Prof. Namrata Shroff**
Internal Guide &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Head of the Department
<br><br>
Date: ____________

---

<div style="page-break-after: always;"></div>

**[INSERT ORIGINAL COMPANY COMPLETION/OFFER CERTIFICATE HERE FROM LINKVERSE LABS]**
*(Make sure to scan and insert the official letter you received as a full-page image).*

---

<div style="page-break-after: always;"></div>

<div style="text-align: center;">

**GUJARAT TECHNOLOGICAL UNIVERSITY**
<br>
**CHANDKHEDA, AHMEDABAD**
<br><br>
**DECLARATION**

</div>

We hereby declare that the Internship / Project report submitted along with the Internship-Project entitled **MEDAI+ : AI Powered Healthcare Assistance Platform** submitted in partial fulfillment for the degree of Bachelor of Engineering in Computer Engineering to Gujarat Technological University, Ahmedabad, is a bonafide record of original project work carried out by me at **LinkVerse Labs Pvt. Ltd.** under the supervision of **Mr. Harshdeepsinh Chudasama** and that no part of this report has been directly copied from any students’ reports or taken from any other source, without providing due reference. We further declare that the content presented herein is a true representation of our efforts and the technical implementations achieved during the internship period.
<br><br><br>

**NAME OF STUDENT** &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; **ENROLLMENT NO.**
<br>
Harsh Mistry &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;220140107023
<br><br>
**Signature of Student:** ___________________

---

<div style="page-break-after: always;"></div>

<div style="text-align: center;">

**ACKNOWLEDGEMENT**

</div>

I would like to express my deepest and most sincere gratitude to all those individuals and organizations who guided, supported, and mentored me during the successful completion of my 8th-semester internship project report entitled **“MEDAI+ : AI Powered Healthcare Assistance Platform.”** 

First and foremost, I would like to express my heartfelt thanks to my Internal Guide and the Head of the Computer Engineering Department at Government Engineering College Bharuch. Their valuable technical guidance, continuous encouragement, and constructive suggestions throughout the preparation and evaluation of this project report were instrumental in shaping the academic rigor of this document.

I am highly thankful to **LinkVerse Labs Pvt. Ltd., Ahmedabad**, for providing me with the opportunity to work as a Web Development Intern in the Product Development Department. This intensive internship program served as a pivotal learning experience, giving me valuable practical exposure to real-world cloud architecture, modern web development workflows, and artificial intelligence model integrations. 

I would like to sincerely thank my industry mentor, Mr. Harshdeepsinh Chudasama, and the technical team at LinkVerse Labs for their professional guidance, timely feedback, and continuous support during the internship period. Their mentorship helped me understand professional software engineering practices, such as modular feature implementation, dynamic debugging, rigorous code documentation, and collaborative module development using Git operations in an online decentralized environment.

Special appreciation is extended to the global open-source community. The availability of powerful frameworks and resources such as React, Node.js, Express, MongoDB schemas, Scikit-Learn algorithms, and the robust local AI inferencing tools provided by Ollama made the complex architecture of MEDAI+ feasible. 

I would also like to express our profound gratitude to my family and friends for their unwavering constant support, motivation, and encouragement throughout my academic and internship journey. Their belief in my potential has been a constant driving force.

Finally, I am thankful to everyone who directly or indirectly contributed to the successful completion, deployment, and testing of this project platform. 

**HARSH MISTRY**
**(220140107023)**

---

<div style="page-break-after: always;"></div>

<div style="text-align: center;">

**ABSTRACT**

</div>

The **MEDAI+ : AI Powered Healthcare Assistance Platform** is a premium, intelligent healthcare ecosystem engineered to bridge the critical gap between preliminary medical analysis, dynamic wellness management, and professional remote consultation. In the modern era of digitized health, existing platforms often lack the integration of advanced conversational AI while failing to secure sensitive health biometrics. Built with a primary focus on **privacy-first intelligence**, high-speed algorithmic inference, and **high-performance aesthetics**, MEDAI+ integrates a unique **Hybrid AI Architecture** combining localized large language models via Ollama with robust multimodal cloud intelligence provided by Google Gemini 2.0 Flash.

The foundational objective of this internship project was to develop a scalable, secure, and user-centric healthcare assistance interface that enables users to obtain rapid preliminary medical insights based on localized symptoms, monitor their personal health metrics interactively, and securely connect with certified healthcare professionals via a centralized appointment booking system.

The system architecture heavily utilizes the **MERN Stack** (MongoDB, Express.js, React 19, Node.js) for end-to-end full-stack development, significantly enhanced with **Tailwind CSS 4** and **Framer Motion** to deliver a "Medical Elite" user interface marked by glassmorphism effects and seamless micro-animations. The logical infrastructure comprises a dual-portal system: 

1. **The Patient Portal**: This module allows registered users to interact with a localized, HIPAA-friendly AI health assistant, perform symptom-driven disease prediction mapping, track dynamic wellness activities (diet, exercise routines), analyze food product ingredients using vision intelligence, and visualize important health parameters (BMI, blood pressure) through interactive SVG rendering using Recharts.
2. **The Doctor Dashboard**: A highly secure environment enabling medical professionals to manage logistical appointments, access encrypted patient medical details, and optimally schedule remote or physical consultations.

Technical highlights developed during this internship include the integration of **Zustand** for complex global state orchestration without the boilerplate overhead of Redux, and the deployment of a Python-based machine learning pipeline utilizing **Scikit-Learn** classifers (such as Support Vector Machines) for multi-class symptom analysis. Ultimately, the MEDAI+ project demonstrates the successful and practical real-world application of cutting-edge web technologies, emphasizing how artificial intelligence can be responsibly deployed to improve healthcare accessibility, deliver instantaneous preliminary diagnosis, enhance proactive health awareness, and foster a connected patient-doctor digital ecosystem.

---

<div style="page-break-after: always;"></div>

<div style="text-align: center;">

**TABLE OF CONTENTS**

</div>

*Use Microsoft Word's auto-generate Table of Contents feature here to accurately capture the page numbers once you paste all the chapters together.*

**List of Figures**
*Auto-generate your list of figures here ensuring each diagram has a caption.*

**List of Tables**
*Auto-generate your list of tables here.*
