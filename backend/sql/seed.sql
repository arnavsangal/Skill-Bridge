INSERT INTO users (id, name, email, password, timezone)
VALUES
  ('u1', 'Aman Srivastava', 'aryan0606@skillswap.com', 'aryan123', 'Asia/Kolkata'),
  ('u2', 'Shivansh Panwar', 'arnav1208@skillswap.com', 'arnav123', 'Asia/Kolkata'),
  ('u3', 'Adarsh Mishra', 'shikhar1710@skillswap.com', 'shikhar123', 'Asia/Kolkata')
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  password = EXCLUDED.password,
  timezone = EXCLUDED.timezone;

INSERT INTO profiles (user_id, primary_field, teach_skills, learn_skills, teach_ratings)
VALUES
  ('u1', 'Software Development', '["React","Public Speaking","Excel Automation"]', '["Video Editing","System Design"]', '{"React":4,"Public Speaking":4,"Excel Automation":3}'),
  ('u2', 'Design', '["Branding","UI Design","Figma"]', '["Node.js","SQL"]', '{"Branding":4,"UI Design":4,"Figma":5}'),
  ('u3', 'Data & Analytics', '["Python","Data Storytelling"]', '["React","Negotiation"]', '{"Python":4,"Data Storytelling":4}')
ON CONFLICT (user_id) DO UPDATE SET
  primary_field = EXCLUDED.primary_field,
  teach_skills = EXCLUDED.teach_skills,
  learn_skills = EXCLUDED.learn_skills,
  teach_ratings = EXCLUDED.teach_ratings,
  updated_at = CURRENT_TIMESTAMP;
