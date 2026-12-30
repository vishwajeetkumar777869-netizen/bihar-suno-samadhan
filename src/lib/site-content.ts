export const FAQS = [
  { q: "Who can register a complaint?", a: "Any citizen can register a complaint about a service of a government department in Siwan district. You sign in with your email or Google account first, so your complaints stay linked to you." },
  { q: "What is a Grievance ID?", a: "Every complaint gets a unique ID such as BGR-2026-SIW-001001. The middle letters (SIW) stand for Siwan. Use it on the Track Complaint page to see progress at any time." },
  { q: "How long does resolution take?", a: "Each department has a resolution time, between 15 and 30 days. The deadline is shown on your complaint. A complaint that crosses its deadline is automatically raised to a higher authority." },
  { q: "Who works on my complaint?", a: "The administration forwards it to the District Magistrate of your district, who assigns it to a department. The Head of Department gives it to an officer, who must upload an Action Taken Report with proof." },
  { q: "What if I am not satisfied with the resolution?", a: "After a complaint is closed you can rate the resolution. If the problem is not actually fixed, reopen the complaint from your dashboard and it returns to the District Magistrate." },
  { q: "Can I track a complaint without signing in?", a: "Yes. The Track Complaint page shows the status and timeline for a Grievance ID. Personal details and the complaint text are shown only after you sign in." },
  { q: "Which documents can I attach?", a: "Photographs (JPG, PNG) and PDF files, up to 5 files of 5 MB each." },
];

export const WORKFLOW_STEPS = [
  { who: "Citizen", title: "Complaint submitted", text: "You register the complaint with block, panchayat, department and supporting documents. A Grievance ID is generated immediately." },
  { who: "Administration", title: "Received by administration", text: "The Super Admin reviews the complaint, sets its priority and forwards it to the District Magistrate of the district." },
  { who: "District Magistrate", title: "Assigned to department", text: "The DM assigns the complaint to the right department in the district, and can transfer it if it was filed under the wrong one." },
  { who: "Head of Department", title: "Assigned to officer", text: "The Head of Department assigns an officer and sets the resolution deadline." },
  { who: "Department Officer", title: "Action taken", text: "The officer works on the complaint, adds remarks and submits an Action Taken Report with photographs or documents as proof." },
  { who: "Head of Department", title: "Verification", text: "The Head of Department checks the report. An incomplete report is returned to the officer." },
  { who: "District Magistrate", title: "Final resolution", text: "The DM reviews the resolution and closes the complaint, or sends it back for rework." },
  { who: "Citizen", title: "Feedback", text: "You rate the resolution. If the problem remains, you can reopen the complaint." },
];

// Sample contact details: replace with the real helpline before launch.
export const HELPLINE = { phone: "1800-000-0000", email: "support@example.gov.in", hours: "Monday to Saturday, 10:00 am – 6:00 pm" };
