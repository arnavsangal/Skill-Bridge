INSERT INTO swaps (
  id, from_user_id, to_user_id, offer_skill, want_skill, message, status,
  completed_by_from, completed_by_to, completed_at, created_at, updated_at
)
VALUES
  (
    '11111111-1111-4111-8111-111111111111',
    'u16', 'u17',
    'React', 'SEO',
    'I can help with React basics and component structure.',
    'accepted',
    false, false, NULL,
    CURRENT_TIMESTAMP - INTERVAL '12 days',
    CURRENT_TIMESTAMP - INTERVAL '2 days'
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    'u18', 'u19',
    'Python', 'Figma',
    'Want to exchange analytics scripting for design guidance.',
    'completed',
    true, true, CURRENT_TIMESTAMP - INTERVAL '4 days',
    CURRENT_TIMESTAMP - INTERVAL '15 days',
    CURRENT_TIMESTAMP - INTERVAL '4 days'
  ),
  (
    '33333333-3333-4333-8333-333333333333',
    'u20', 'u21',
    'Ethical Hacking', 'Java',
    'Let us do a security for backend development swap.',
    'pending',
    false, false, NULL,
    CURRENT_TIMESTAMP - INTERVAL '1 day',
    CURRENT_TIMESTAMP - INTERVAL '1 day'
  ),
  (
    '44444444-4444-4444-8444-444444444444',
    'u22', 'u23',
    'Public Speaking', 'Excel Automation',
    'I can help with speaking confidence if you teach dashboard automation.',
    'accepted',
    false, false, NULL,
    CURRENT_TIMESTAMP - INTERVAL '8 days',
    CURRENT_TIMESTAMP - INTERVAL '12 hours'
  ),
  (
    '55555555-5555-4555-8555-555555555555',
    'u24', 'u25',
    'User Research', 'Node.js',
    'Looking to pair on product research and backend APIs.',
    'rejected',
    false, false, NULL,
    CURRENT_TIMESTAMP - INTERVAL '10 days',
    CURRENT_TIMESTAMP - INTERVAL '9 days'
  ),
  (
    '66666666-6666-4666-8666-666666666666',
    'u26', 'u27',
    'Machine Learning', 'Video Editing',
    'ML workflow help in exchange for short-form video editing.',
    'completed',
    true, true, CURRENT_TIMESTAMP - INTERVAL '3 days',
    CURRENT_TIMESTAMP - INTERVAL '13 days',
    CURRENT_TIMESTAMP - INTERVAL '3 days'
  ),
  (
    '77777777-7777-4777-8777-777777777777',
    'u28', 'u29',
    'Selenium', 'Resume Review',
    'Automation testing guidance for placement prep support.',
    'accepted',
    false, false, NULL,
    CURRENT_TIMESTAMP - INTERVAL '7 days',
    CURRENT_TIMESTAMP - INTERVAL '20 hours'
  ),
  (
    '88888888-8888-4888-8888-888888888888',
    'u30', 'u31',
    'C++', 'Agile',
    'Would like to exchange coding prep with project management methods.',
    'completed',
    true, true, CURRENT_TIMESTAMP - INTERVAL '6 days',
    CURRENT_TIMESTAMP - INTERVAL '16 days',
    CURRENT_TIMESTAMP - INTERVAL '6 days'
  ),
  (
    '99999999-9999-4999-8999-999999999999',
    'u32', 'u33',
    'AWS Basics', 'Typography',
    'Cloud fundamentals for design system fundamentals.',
    'pending',
    false, false, NULL,
    CURRENT_TIMESTAMP - INTERVAL '6 hours',
    CURRENT_TIMESTAMP - INTERVAL '6 hours'
  ),
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'u34', 'u35',
    'Statistics', 'Pitching',
    'Would like to trade data foundations with startup pitching practice.',
    'accepted',
    false, false, NULL,
    CURRENT_TIMESTAMP - INTERVAL '11 days',
    CURRENT_TIMESTAMP - INTERVAL '5 hours'
  )
ON CONFLICT (id) DO UPDATE SET
  from_user_id = EXCLUDED.from_user_id,
  to_user_id = EXCLUDED.to_user_id,
  offer_skill = EXCLUDED.offer_skill,
  want_skill = EXCLUDED.want_skill,
  message = EXCLUDED.message,
  status = EXCLUDED.status,
  completed_by_from = EXCLUDED.completed_by_from,
  completed_by_to = EXCLUDED.completed_by_to,
  completed_at = EXCLUDED.completed_at,
  created_at = EXCLUDED.created_at,
  updated_at = EXCLUDED.updated_at;

INSERT INTO swap_messages (id, swap_id, sender_id, text, created_at)
VALUES
  ('10000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'u16', 'Hi Harsh, I can start with hooks and state management this weekend.', CURRENT_TIMESTAMP - INTERVAL '3 days'),
  ('10000000-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', 'u17', 'Perfect. I will help you plan keyword clusters for your portfolio site.', CURRENT_TIMESTAMP - INTERVAL '3 days' + INTERVAL '10 minutes'),
  ('10000000-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111', 'u16', 'Let us do one live session and then share notes in chat.', CURRENT_TIMESTAMP - INTERVAL '2 days'),

  ('20000000-0000-4000-8000-000000000001', '22222222-2222-4222-8222-222222222222', 'u18', 'I have uploaded the Python notebook structure.', CURRENT_TIMESTAMP - INTERVAL '11 days'),
  ('20000000-0000-4000-8000-000000000002', '22222222-2222-4222-8222-222222222222', 'u19', 'Great. I will send the Figma spacing checklist after the call.', CURRENT_TIMESTAMP - INTERVAL '11 days' + INTERVAL '18 minutes'),
  ('20000000-0000-4000-8000-000000000003', '22222222-2222-4222-8222-222222222222', 'u18', 'Thanks, the final practice session helped a lot.', CURRENT_TIMESTAMP - INTERVAL '5 days'),

  ('40000000-0000-4000-8000-000000000001', '44444444-4444-4444-8444-444444444444', 'u22', 'Can we do a mock presentation before the next swap?', CURRENT_TIMESTAMP - INTERVAL '1 day'),
  ('40000000-0000-4000-8000-000000000002', '44444444-4444-4444-8444-444444444444', 'u23', 'Yes, and I will also show how to automate the monthly report in Excel.', CURRENT_TIMESTAMP - INTERVAL '1 day' + INTERVAL '12 minutes'),

  ('60000000-0000-4000-8000-000000000001', '66666666-6666-4666-8666-666666666666', 'u26', 'I have shared the data cleaning notebook.', CURRENT_TIMESTAMP - INTERVAL '9 days'),
  ('60000000-0000-4000-8000-000000000002', '66666666-6666-4666-8666-666666666666', 'u27', 'Nice. I edited the video and added captions for the explanation.', CURRENT_TIMESTAMP - INTERVAL '9 days' + INTERVAL '20 minutes'),
  ('60000000-0000-4000-8000-000000000003', '66666666-6666-4666-8666-666666666666', 'u26', 'Session complete. The demo output looks much better now.', CURRENT_TIMESTAMP - INTERVAL '3 days'),

  ('70000000-0000-4000-8000-000000000001', '77777777-7777-4777-8777-777777777777', 'u28', 'I can walk you through test-case design tonight.', CURRENT_TIMESTAMP - INTERVAL '22 hours'),
  ('70000000-0000-4000-8000-000000000002', '77777777-7777-4777-8777-777777777777', 'u29', 'Works for me. I will review your resume after that.', CURRENT_TIMESTAMP - INTERVAL '21 hours' + INTERVAL '15 minutes'),

  ('80000000-0000-4000-8000-000000000001', '88888888-8888-4888-8888-888888888888', 'u30', 'Your sprint planning template was really helpful.', CURRENT_TIMESTAMP - INTERVAL '8 days'),
  ('80000000-0000-4000-8000-000000000002', '88888888-8888-4888-8888-888888888888', 'u31', 'And your OOP revision sheet is solid for placements.', CURRENT_TIMESTAMP - INTERVAL '8 days' + INTERVAL '11 minutes'),
  ('80000000-0000-4000-8000-000000000003', '88888888-8888-4888-8888-888888888888', 'u30', 'Thanks, let us mark this one complete.', CURRENT_TIMESTAMP - INTERVAL '6 days'),

  ('a0000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'u34', 'I can explain hypothesis testing with examples.', CURRENT_TIMESTAMP - INTERVAL '7 hours'),
  ('a0000000-0000-4000-8000-000000000002', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'u35', 'Perfect. I will help you refine the investor pitch after that.', CURRENT_TIMESTAMP - INTERVAL '6 hours' + INTERVAL '5 minutes')
ON CONFLICT (id) DO UPDATE SET
  swap_id = EXCLUDED.swap_id,
  sender_id = EXCLUDED.sender_id,
  text = EXCLUDED.text,
  created_at = EXCLUDED.created_at;

INSERT INTO video_sessions (
  id, swap_id, started_by, started_at, ended_at, ended_by, duration_seconds, credits_awarded
)
VALUES
  (
    'b1111111-1111-4111-8111-111111111111',
    '22222222-2222-4222-8222-222222222222',
    'u18',
    CURRENT_TIMESTAMP - INTERVAL '10 days',
    CURRENT_TIMESTAMP - INTERVAL '10 days' + INTERVAL '38 minutes',
    'u19',
    2280,
    7
  ),
  (
    'b2222222-2222-4222-8222-222222222222',
    '66666666-6666-4666-8666-666666666666',
    'u26',
    CURRENT_TIMESTAMP - INTERVAL '8 days',
    CURRENT_TIMESTAMP - INTERVAL '8 days' + INTERVAL '27 minutes',
    'u27',
    1620,
    5
  ),
  (
    'b3333333-3333-4333-8333-333333333333',
    '88888888-8888-4888-8888-888888888888',
    'u30',
    CURRENT_TIMESTAMP - INTERVAL '7 days',
    CURRENT_TIMESTAMP - INTERVAL '7 days' + INTERVAL '46 minutes',
    'u31',
    2760,
    9
  ),
  (
    'b4444444-4444-4444-8444-444444444444',
    '11111111-1111-4111-8111-111111111111',
    'u16',
    CURRENT_TIMESTAMP - INTERVAL '2 days',
    CURRENT_TIMESTAMP - INTERVAL '2 days' + INTERVAL '19 minutes',
    'u17',
    1140,
    3
  )
ON CONFLICT (id) DO UPDATE SET
  swap_id = EXCLUDED.swap_id,
  started_by = EXCLUDED.started_by,
  started_at = EXCLUDED.started_at,
  ended_at = EXCLUDED.ended_at,
  ended_by = EXCLUDED.ended_by,
  duration_seconds = EXCLUDED.duration_seconds,
  credits_awarded = EXCLUDED.credits_awarded;

INSERT INTO call_invites (
  id, swap_id, from_user_id, to_user_id, status, created_at, responded_at
)
VALUES
  (
    'c1111111-1111-4111-8111-111111111111',
    '11111111-1111-4111-8111-111111111111',
    'u16', 'u17', 'ended',
    CURRENT_TIMESTAMP - INTERVAL '2 days' - INTERVAL '3 minutes',
    CURRENT_TIMESTAMP - INTERVAL '2 days' + INTERVAL '19 minutes'
  ),
  (
    'c2222222-2222-4222-8222-222222222222',
    '44444444-4444-4444-8444-444444444444',
    'u22', 'u23', 'waiting',
    CURRENT_TIMESTAMP - INTERVAL '15 minutes',
    NULL
  ),
  (
    'c3333333-3333-4333-8333-333333333333',
    '77777777-7777-4777-8777-777777777777',
    'u28', 'u29', 'accepted',
    CURRENT_TIMESTAMP - INTERVAL '40 minutes',
    CURRENT_TIMESTAMP - INTERVAL '37 minutes'
  )
ON CONFLICT (id) DO UPDATE SET
  swap_id = EXCLUDED.swap_id,
  from_user_id = EXCLUDED.from_user_id,
  to_user_id = EXCLUDED.to_user_id,
  status = EXCLUDED.status,
  created_at = EXCLUDED.created_at,
  responded_at = EXCLUDED.responded_at;

INSERT INTO call_ratings (
  id, session_id, swap_id, rater_user_id, ratee_user_id, stars, comment, created_at
)
VALUES
  (
    'd1111111-1111-4111-8111-111111111111',
    'b1111111-1111-4111-8111-111111111111',
    '22222222-2222-4222-8222-222222222222',
    'u18', 'u19', 5,
    'Clear Figma walkthrough and practical feedback.',
    CURRENT_TIMESTAMP - INTERVAL '9 days'
  ),
  (
    'd2222222-2222-4222-8222-222222222222',
    'b1111111-1111-4111-8111-111111111111',
    '22222222-2222-4222-8222-222222222222',
    'u19', 'u18', 4,
    'Explained Python workflow with good examples.',
    CURRENT_TIMESTAMP - INTERVAL '9 days'
  ),
  (
    'd3333333-3333-4333-8333-333333333333',
    'b2222222-2222-4222-8222-222222222222',
    '66666666-6666-4666-8666-666666666666',
    'u26', 'u27', 5,
    'Great editing tips and pacing suggestions.',
    CURRENT_TIMESTAMP - INTERVAL '7 days'
  ),
  (
    'd4444444-4444-4444-8444-444444444444',
    'b2222222-2222-4222-8222-222222222222',
    '66666666-6666-4666-8666-666666666666',
    'u27', 'u26', 4,
    'Machine learning breakdown was easy to follow.',
    CURRENT_TIMESTAMP - INTERVAL '7 days'
  ),
  (
    'd5555555-5555-4555-8555-555555555555',
    'b3333333-3333-4333-8333-333333333333',
    '88888888-8888-4888-8888-888888888888',
    'u30', 'u31', 4,
    'Agile framework explanation was structured and useful.',
    CURRENT_TIMESTAMP - INTERVAL '6 days'
  ),
  (
    'd6666666-6666-4666-8666-666666666666',
    'b3333333-3333-4333-8333-333333333333',
    '88888888-8888-4888-8888-888888888888',
    'u31', 'u30', 5,
    'Strong problem-solving session for OOP and C++.',
    CURRENT_TIMESTAMP - INTERVAL '6 days'
  )
ON CONFLICT (id) DO UPDATE SET
  session_id = EXCLUDED.session_id,
  swap_id = EXCLUDED.swap_id,
  rater_user_id = EXCLUDED.rater_user_id,
  ratee_user_id = EXCLUDED.ratee_user_id,
  stars = EXCLUDED.stars,
  comment = EXCLUDED.comment,
  created_at = EXCLUDED.created_at;

INSERT INTO connection_ratings (
  id, swap_id, rater_user_id, ratee_user_id, stars, comment, created_at
)
VALUES
  (
    'e1111111-1111-4111-8111-111111111111',
    '22222222-2222-4222-8222-222222222222',
    'u18', 'u19', 5,
    'Very helpful design guidance throughout the swap.',
    CURRENT_TIMESTAMP - INTERVAL '4 days'
  ),
  (
    'e2222222-2222-4222-8222-222222222222',
    '22222222-2222-4222-8222-222222222222',
    'u19', 'u18', 4,
    'Reliable and well-prepared during every session.',
    CURRENT_TIMESTAMP - INTERVAL '4 days'
  ),
  (
    'e3333333-3333-4333-8333-333333333333',
    '66666666-6666-4666-8666-666666666666',
    'u26', 'u27', 5,
    'Excellent collaboration and quick feedback turnaround.',
    CURRENT_TIMESTAMP - INTERVAL '3 days'
  ),
  (
    'e4444444-4444-4444-8444-444444444444',
    '66666666-6666-4666-8666-666666666666',
    'u27', 'u26', 4,
    'Great exchange overall and good communication.',
    CURRENT_TIMESTAMP - INTERVAL '3 days'
  ),
  (
    'e5555555-5555-4555-8555-555555555555',
    '88888888-8888-4888-8888-888888888888',
    'u30', 'u31', 4,
    'The project management advice was directly useful.',
    CURRENT_TIMESTAMP - INTERVAL '6 days'
  ),
  (
    'e6666666-6666-4666-8666-666666666666',
    '88888888-8888-4888-8888-888888888888',
    'u31', 'u30', 5,
    'Very strong coding mentorship and practice support.',
    CURRENT_TIMESTAMP - INTERVAL '6 days'
  )
ON CONFLICT (id) DO UPDATE SET
  swap_id = EXCLUDED.swap_id,
  rater_user_id = EXCLUDED.rater_user_id,
  ratee_user_id = EXCLUDED.ratee_user_id,
  stars = EXCLUDED.stars,
  comment = EXCLUDED.comment,
  created_at = EXCLUDED.created_at;
