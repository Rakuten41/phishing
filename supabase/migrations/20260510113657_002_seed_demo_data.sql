/*
  # Seed Demo Data

  1. Inserts
    - Organization: "Acme Corp"
    - Phishing templates: 5 realistic scenarios
    - Training modules: 5 cybersecurity education modules
  2. Notes
    - No user profiles inserted (created on signup)
    - Templates cover: credential harvesting, CEO fraud, malware delivery, urgent IT notice, gift card scam
    - Training covers: phishing awareness, password security, social engineering, email safety, incident reporting
*/

INSERT INTO organizations (id, name, industry, size) VALUES
  ('a1b2c3d4-e5f6-7890-abcd-ef1234567890', 'Acme Corp', 'Technology', 'medium');

INSERT INTO phishing_templates (name, category, subject, body, sender_name, sender_email, landing_page_url, difficulty, organization_id) VALUES
  ('IT Password Reset', 'credential_harvest',
   'Urgent: Password Reset Required',
   '<p>Dear Employee,</p><p>We have detected unusual activity on your account. Please reset your password immediately by clicking the link below.</p><p><a href="{{landing_url}}">Reset Password Now</a></p><p>If you do not reset your password within 24 hours, your account will be locked.</p><p>IT Security Team</p>',
   'IT Helpdesk', 'it-helpdesk@acme-security.com', 'https://security-check.acme-corp.com/reset', 'easy', 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'),

  ('CEO Gift Card Request', 'ceo_fraud',
   'Quick Favor Needed',
   '<p>Hi,</p><p>I need you to purchase some gift cards for a client appreciation event today. Can you get 5 Amazon gift cards at $200 each? I will reimburse you right away.</p><p>Please confirm and I will send the details. This is time-sensitive.</p><p>Thanks,<br>CEO</p>',
   'CEO John Mitchell', 'ceo.jmitchell@acme-corp.com', '', 'medium', 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'),

  ('Document Sharing Link', 'malware',
   'Shared Document: Q4 Financial Report',
   '<p>Hello,</p><p>The Q4 financial report has been shared with you. Please review the document at your earliest convenience.</p><p><a href="{{landing_url}}">View Document</a></p><p>Note: This link will expire in 48 hours.</p><p>Finance Department</p>',
   'Finance Team', 'finance@acme-reports.com', 'https://docs.acme-shared.com/q4-report', 'hard', 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'),

  ('Urgent IT Notice', 'credential_harvest',
   'Action Required: Security Update',
   '<p>Dear Team,</p><p>A critical security vulnerability has been identified in our systems. All employees must verify their credentials immediately to apply the emergency patch.</p><p><a href="{{landing_url}}">Verify Credentials</a></p><p>Failure to verify within 12 hours will result in temporary account suspension.</p><p>Information Security</p>',
   'Security Operations', 'secops@acme-urgent.com', 'https://verify.acme-security.net/update', 'medium', 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'),

  ('Holiday Bonus Notification', 'ceo_fraud',
   'Holiday Bonus Information',
   '<p>Dear Employee,</p><p>Great news! The company has approved holiday bonuses for all staff. To receive your bonus, please confirm your banking details through the link below.</p><p><a href="{{landing_url}}">Confirm Banking Details</a></p><p>Bonuses will be processed within 3 business days.</p><p>Human Resources</p>',
   'HR Department', 'hr-benefits@acme-hr.com', 'https://benefits.acme-hr.com/bonus', 'easy', 'a1b2c3d4-e5f6-7890-abcd-ef1234567890');

INSERT INTO training_modules (title, description, category, content_type, content, duration_minutes, difficulty, organization_id) VALUES
  ('Phishing Awareness Fundamentals',
   'Learn to identify and report phishing attempts targeting your organization.',
   'phishing', 'article',
   '{"sections": [{"title": "What is Phishing?", "body": "Phishing is a cyberattack that uses disguised email as a weapon. The goal is to trick the recipient into believing that the message is something they want or need and to click a link or download an attachment."}, {"title": "Red Flags to Watch For", "body": "1. Urgent or threatening language 2. Requests for sensitive information 3. Unexpected attachments or links 4. Mismatched sender addresses 5. Poor grammar and spelling 6. Generic greetings instead of your name"}, {"title": "What To Do", "body": "If you suspect a phishing email: Do not click any links. Do not reply. Report it immediately using the Report Phishing button. Delete the email after reporting."}], "quiz": [{"question": "Which of these is a common phishing indicator?", "options": ["Email from a known colleague", "Urgent request for credentials", "Calendar meeting invite", "Company newsletter"], "correct": 1}, {"question": "What should you do if you receive a suspicious email?", "options": ["Click the link to check", "Reply to ask if it is real", "Report it and delete", "Forward to coworkers"], "correct": 2}]}',
   15, 'beginner', 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'),

  ('Password Security Best Practices',
   'Strengthen your passwords and protect your accounts from unauthorized access.',
   'password_security', 'article',
   '{"sections": [{"title": "Why Passwords Matter", "body": "Weak passwords are the leading cause of data breaches. 81% of hacking-related breaches leverage stolen or weak passwords."}, {"title": "Creating Strong Passwords", "body": "Use at least 12 characters. Mix uppercase, lowercase, numbers, and symbols. Avoid personal information. Use a unique password for each account."}, {"title": "Password Managers", "body": "Use an approved password manager to generate and store complex passwords. Never share your master password. Enable MFA wherever possible."}], "quiz": [{"question": "What is the minimum recommended password length?", "options": ["6 characters", "8 characters", "12 characters", "4 characters"], "correct": 2}, {"question": "Should you reuse passwords across different accounts?", "options": ["Yes, it is easier", "Only for low-risk accounts", "No, use unique passwords", "Only if they are complex"], "correct": 2}]}',
   10, 'beginner', 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'),

  ('Social Engineering Defense',
   'Understand how attackers manipulate human psychology to gain access to systems and data.',
   'social_engineering', 'article',
   '{"sections": [{"title": "What is Social Engineering?", "body": "Social engineering attacks exploit human psychology rather than technical vulnerabilities. Attackers manipulate people into breaking security procedures or giving up confidential information."}, {"title": "Common Techniques", "body": "Pretexting: Creating a fabricated scenario to extract information. Baiting: Leaving infected devices in public places. Tailgating: Following authorized personnel into secure areas. Vishing: Voice-based phishing calls."}, {"title": "Defense Strategies", "body": "Verify identities before sharing information. Never let strangers tailgate. Question unusual requests, even from authority figures. Report suspicious interactions immediately."}], "quiz": [{"question": "What is pretexting?", "options": ["Sending fake emails", "Creating a fabricated scenario to extract info", "Physically following someone", "Making threatening calls"], "correct": 1}, {"question": "How should you handle an unusual request from a manager?", "options": ["Comply immediately", "Verify through another channel", "Ignore it", "Share with colleagues"], "correct": 1}]}',
   20, 'intermediate', 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'),

  ('Email Safety and Verification',
   'Advanced techniques for verifying email authenticity and avoiding email-based attacks.',
   'phishing', 'article',
   '{"sections": [{"title": "Email Header Analysis", "body": "Check the sender domain carefully. Look for slight misspellings. Verify the Reply-To address matches the From address. Check the Received headers for the actual sending server."}, {"title": "Link Verification", "body": "Hover over links before clicking to see the actual URL. Look for HTTPS but know that phishing sites can also use HTTPS. Be wary of URL shorteners. Check for IP addresses instead of domain names in URLs."}, {"title": "Attachment Safety", "body": "Never open unexpected attachments. Scan all attachments with antivirus. Be cautious of .exe, .scr, .zip files. Even .pdf and .docx can contain malicious macros."}], "quiz": [{"question": "What should you check before clicking an email link?", "options": ["The email font", "The actual URL by hovering", "The time it was sent", "The number of recipients"], "correct": 1}, {"question": "Can phishing sites use HTTPS?", "options": ["No, only legitimate sites use HTTPS", "Yes, HTTPS does not guarantee legitimacy", "Only if they are verified", "HTTPS means the site is safe"], "correct": 1}]}',
   15, 'intermediate', 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'),

  ('Incident Reporting Procedures',
   'Know exactly what to do when you encounter a security incident.',
   'phishing', 'article',
   '{"sections": [{"title": "Why Reporting Matters", "body": "Quick reporting can prevent a single phishing email from becoming a company-wide breach. The average cost of a data breach is $4.45 million. Early detection reduces impact by up to 60%."}, {"title": "Step-by-Step Reporting", "body": "1. Do not interact with the suspicious content. 2. Click the Report Phishing button in your email client. 3. If no button exists, forward the email to security. 4. Contact IT Security if you accidentally clicked a link. 5. Change your password immediately if you entered credentials."}, {"title": "After Reporting", "body": "IT Security will investigate and block the threat. You may be asked for additional details. Your report helps protect the entire organization. There is no penalty for reporting — even false positives are welcome."}], "quiz": [{"question": "What should you do first if you receive a phishing email?", "options": ["Click the link to verify", "Report it without interacting", "Forward to colleagues", "Delete and ignore"], "correct": 1}, {"question": "Is there a penalty for reporting a false positive?", "options": ["Yes, you may be disciplined", "No, reporting is always encouraged", "Only if it happens repeatedly", "Depends on your manager"], "correct": 1}]}',
   10, 'beginner', 'a1b2c3d4-e5f6-7890-abcd-ef1234567890');
