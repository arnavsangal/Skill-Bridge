INSERT INTO users (id, name, email, password, timezone)
VALUES
  ('u16', 'Riya Kapoor', 'riya.kapoor@skillswap.com', 'riya123', 'Asia/Kolkata'),
  ('u17', 'Harsh Verma', 'harsh.verma@skillswap.com', 'harsh123', 'Asia/Kolkata'),
  ('u18', 'Neha Singh', 'neha.singh@skillswap.com', 'neha123', 'Asia/Kolkata'),
  ('u19', 'Aarav Mehta', 'aarav.mehta@skillswap.com', 'aarav123', 'Asia/Kolkata'),
  ('u20', 'Kriti Malhotra', 'kriti.malhotra@skillswap.com', 'kriti123', 'Asia/Kolkata'),
  ('u21', 'Rohit Saini', 'rohit.saini@skillswap.com', 'rohit123', 'Asia/Kolkata'),
  ('u22', 'Sneha Tiwari', 'sneha.tiwari@skillswap.com', 'sneha123', 'Asia/Kolkata'),
  ('u23', 'Yash Raj', 'yash.raj@skillswap.com', 'yash123', 'Asia/Kolkata'),
  ('u24', 'Tanvi Bhatia', 'tanvi.bhatia@skillswap.com', 'tanvi123', 'Asia/Kolkata'),
  ('u25', 'Nikhil Rao', 'nikhil.rao@skillswap.com', 'nikhil123', 'Asia/Kolkata'),
  ('u26', 'Ishita Jain', 'ishita.jain@skillswap.com', 'ishita123', 'Asia/Kolkata'),
  ('u27', 'Dev Malhotra', 'dev.malhotra@skillswap.com', 'dev123', 'Asia/Kolkata'),
  ('u28', 'Mehul Arora', 'mehul.arora@skillswap.com', 'mehul123', 'Asia/Kolkata'),
  ('u29', 'Prisha Nanda', 'prisha.nanda@skillswap.com', 'prisha123', 'Asia/Kolkata'),
  ('u30', 'Kabir Bansal', 'kabir.bansal@skillswap.com', 'kabir123', 'Asia/Kolkata'),
  ('u31', 'Simran Kaur', 'simran.kaur@skillswap.com', 'simran123', 'Asia/Kolkata'),
  ('u32', 'Arjun Nair', 'arjun.nair@skillswap.com', 'arjun123', 'Asia/Kolkata'),
  ('u33', 'Diya Chawla', 'diya.chawla@skillswap.com', 'diya123', 'Asia/Kolkata'),
  ('u34', 'Manav Khanna', 'manav.khanna@skillswap.com', 'manav123', 'Asia/Kolkata'),
  ('u35', 'Sana Qureshi', 'sana.qureshi@skillswap.com', 'sana123', 'Asia/Kolkata')
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  email = EXCLUDED.email,
  password = EXCLUDED.password,
  timezone = EXCLUDED.timezone;

INSERT INTO profiles (user_id, primary_field, avatar, teach_skills, learn_skills, teach_ratings)
VALUES
  ('u16', 'Software Development', '👩‍💻', '["React","JavaScript","Frontend"]', '["System Design","Public Speaking"]', '{"React":5,"JavaScript":4,"Frontend":4}'),
  ('u17', 'Marketing', '🧑‍💼', '["SEO","Content Strategy","Brand Marketing"]', '["Python","UI Design"]', '{"SEO":4,"Content Strategy":5,"Brand Marketing":4}'),
  ('u18', 'Data Analytics', '📊', '["Python","SQL","Power BI"]', '["React","Communication Skills"]', '{"Python":5,"SQL":4,"Power BI":4}'),
  ('u19', 'Design', '🎨', '["Figma","UI Design","Branding"]', '["Node.js","Prompt Engineering"]', '{"Figma":5,"UI Design":4,"Branding":4}'),
  ('u20', 'Cyber Security', '🛡️', '["Network Security","Ethical Hacking"]', '["Cloud Computing","Data Visualization"]', '{"Network Security":4,"Ethical Hacking":4}'),
  ('u21', 'Software Development', '🧑‍🏫', '["Java","DSA","Spring Boot"]', '["Video Editing","Canva"]', '{"Java":5,"DSA":4,"Spring Boot":4}'),
  ('u22', 'Communication', '🎤', '["Public Speaking","Group Discussion","Interview Prep"]', '["Excel","SQL"]', '{"Public Speaking":5,"Group Discussion":4,"Interview Prep":4}'),
  ('u23', 'Finance', '💹', '["Financial Analysis","Excel Automation"]', '["React","Content Writing"]', '{"Financial Analysis":4,"Excel Automation":5}'),
  ('u24', 'Product Design', '🧠', '["User Research","Wireframing","Prototyping"]', '["Java","Backend APIs"]', '{"User Research":4,"Wireframing":5,"Prototyping":4}'),
  ('u25', 'Software Development', '🧑‍💻', '["Node.js","Express","REST APIs"]', '["Figma","Brand Strategy"]', '{"Node.js":4,"Express":4,"REST APIs":5}'),
  ('u26', 'AI & ML', '🤖', '["Machine Learning","Pandas","Data Cleaning"]', '["Presentation Skills","Frontend"]', '{"Machine Learning":4,"Pandas":5,"Data Cleaning":4}'),
  ('u27', 'Content Creation', '🎬', '["Video Editing","YouTube Strategy","Canva"]', '["React","SQL"]', '{"Video Editing":5,"YouTube Strategy":4,"Canva":4}'),
  ('u28', 'Software Testing', '🧪', '["Manual Testing","Automation Testing","Selenium"]', '["Public Speaking","System Design"]', '{"Manual Testing":4,"Automation Testing":4,"Selenium":5}'),
  ('u29', 'Human Resources', '🤝', '["Resume Review","Interview Skills","LinkedIn Branding"]', '["Python","Excel Dashboards"]', '{"Resume Review":4,"Interview Skills":5,"LinkedIn Branding":4}'),
  ('u30', 'Software Development', '⚙️', '["C++","Competitive Programming","OOP"]', '["UI Design","Digital Marketing"]', '{"C++":5,"Competitive Programming":5,"OOP":4}'),
  ('u31', 'Project Management', '📌', '["Agile","Scrum","Team Coordination"]', '["Power BI","Node.js"]', '{"Agile":4,"Scrum":4,"Team Coordination":5}'),
  ('u32', 'Cloud Computing', '☁️', '["AWS Basics","Linux","Deployment"]', '["Figma","Public Speaking"]', '{"AWS Basics":4,"Linux":5,"Deployment":4}'),
  ('u33', 'UI/UX Design', '✨', '["Visual Design","Typography","Design Systems"]', '["Java","SQL"]', '{"Visual Design":4,"Typography":5,"Design Systems":4}'),
  ('u34', 'Data Science', '📈', '["Statistics","Machine Learning","Excel"]', '["Branding","Video Editing"]', '{"Statistics":4,"Machine Learning":4,"Excel":5}'),
  ('u35', 'Entrepreneurship', '🚀', '["Pitching","Business Strategy","Networking"]', '["React","Python"]', '{"Pitching":5,"Business Strategy":4,"Networking":4}')
ON CONFLICT (user_id) DO UPDATE SET
  primary_field = EXCLUDED.primary_field,
  avatar = EXCLUDED.avatar,
  teach_skills = EXCLUDED.teach_skills,
  learn_skills = EXCLUDED.learn_skills,
  teach_ratings = EXCLUDED.teach_ratings,
  updated_at = CURRENT_TIMESTAMP;
