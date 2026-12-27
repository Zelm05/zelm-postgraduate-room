-- seeds/seed.sql · v6（D-044）：既有六表示例 + 认证/社区/社交/私信/通知/勋章/公告示例（本地开发用，非真实用户数据）；帖子 tags 清空为 []
-- 不进 migrations；执行：wrangler d1 execute DB --local --file seeds/seed.sql
-- 幂等：开头按外键依赖逆序 DELETE 全部业务表，再以固定 id 插入；重复执行不主键冲突。
-- 安全：站长账号 admin@example.com 初始密码由部署时环境变量 OWNER_INITIAL_PASSWORD 注入（哈希写入本文件，明文不落盘），上线后必须改密（docs/SECRETS.md）。
-- 密码哈希复现方式见 docs/DATABASE.md §4（PBKDF2-SHA256、100000 次迭代、16 字节随机盐）。

DELETE FROM human_checks;
DELETE FROM announcements;
DELETE FROM tool_shortcuts;
DELETE FROM attachments;
DELETE FROM user_badges;
DELETE FROM badges;
DELETE FROM tree_holes;
DELETE FROM time_capsules;
DELETE FROM notifications;
DELETE FROM messages;
DELETE FROM conversation_members;
DELETE FROM conversations;
DELETE FROM banned_users;
DELETE FROM friend_requests;
DELETE FROM friendships;
DELETE FROM post_favorites;
DELETE FROM post_likes;
DELETE FROM comments;
DELETE FROM posts;
DELETE FROM diaries;
DELETE FROM resources;
DELETE FROM works;
DELETE FROM sessions;
DELETE FROM users;
DELETE FROM checkins;
DELETE FROM checkin_items;
DELETE FROM site_config;

INSERT INTO site_config (config_key, config_value, value_type, note) VALUES
  ('site.title', 'Zelm Postgraduate Room', 'string', '站点名'),
  ('site.slogan', '今天也在，稳稳地往前。', 'string', '站点默认 slogan（取随机候选第 1 条）'),
  ('site.description', 'Zelm Postgraduate Room：记录复习日常、整理资料与项目作品，用小工具把每一天学扎实。', 'string', 'meta description'),
  ('nav.items', '[{"key":"home","label":"首页"},{"key":"life","label":"生活记录"},{"key":"resources","label":"资料库"},{"key":"works","label":"项目作品"},{"key":"community","label":"公共空间"},{"key":"chat","label":"聊天"},{"key":"tools","label":"工具"}]', 'json', 'v4 七项主导航（D-041）'),
  ('home.hero.subtitle', '', 'string', '可空；空时副标题显示随机 slogan'),
  ('home.hero.note', '', 'string', '可空'),
  ('home.hero.slogans', '["今天也在，稳稳地往前。","一页一页，翻到想去的地方。","你写下的每一页，都算数。","给自己一页，慢慢写满。","坐下来，就是今天最好的开始。","不赶路，只走自己的节奏。","灯火亮着，你慢慢来就好。","把今天写扎实，明天自有答案。"]', 'json', '首页随机 slogan 候选 8 条（已去重）'),
  ('resources.subjects', '[{"value":"politics","label":"政治","order":1},{"value":"english","label":"英语","order":2},{"value":"math","label":"数学","order":3},{"value":"major","label":"专业课","order":4}]', 'json', '资料科目：政治 / 英语 / 数学 / 专业课（D-041）'),
  ('weather', '[{"value":"sunny","label":"晴","emoji":"☀️"},{"value":"cloudy","label":"多云","emoji":"⛅"},{"value":"overcast","label":"阴","emoji":"☁️"},{"value":"rain","label":"小雨","emoji":"🌧️"},{"value":"windy","label":"大风","emoji":"💨"}]', 'json', '天气展示映射'),
  ('home.countdown.date', '2027-12-18', 'string', '考研初试日期（D-041）');

-- v2 示例账号：密码均为 PBKDF2-SHA256（100000 次、16 字节盐）
-- admin@example.com 初始密码由部署时环境变量注入（站长，上线后必须改密）
-- user1@example.com / user2@example.com / user3@example.com 密码均为 TestPass123!
INSERT INTO users (id, email, password_hash, password_salt, password_iter, nickname, avatar_url, role, status, bio, target_school, target_major, created_at) VALUES
  (1, 'admin@example.com', 'YXEfLw7jYC9EOoKucDfQV+bSp++ZFyaTi/02iy8bSg0=', 'wPskM1LdlIHsUOuCUAFl3g==', 100000, 'Zelm', '/images/avatars/avatar-1.svg', 'owner', 'active', '自习室看门人', '', '', '2026-12-01 08:00:00'),
  (2, 'user1@example.com', 'GmazUYlLWwIfcTQC+Pln2zLqCvrZC/zzHrOejVxAWJ0=', 'Id078DYZjmb1onlRwu6Dkw==', 100000, '阿柚', '/images/avatars/avatar-2.svg', 'user', 'active', '每天背单词', 'Zelm 大学', '统计学', '2026-12-02 08:00:00'),
  (3, 'user2@example.com', 'GmazUYlLWwIfcTQC+Pln2zLqCvrZC/zzHrOejVxAWJ0=', 'Id078DYZjmb1onlRwu6Dkw==', 100000, '小满', '/images/avatars/avatar-3.svg', 'user', 'active', '408 备考中', 'Zelm 大学', '计算机', '2026-12-03 08:00:00'),
  (4, 'user3@example.com', 'GmazUYlLWwIfcTQC+Pln2zLqCvrZC/zzHrOejVxAWJ0=', 'Id078DYZjmb1onlRwu6Dkw==', 100000, '南栀', '/images/avatars/avatar-4.svg', 'user', 'active', '慢慢来', 'Zelm 大学', '应用统计', '2026-12-04 08:00:00');

-- v3 V2（D-037）：diaries / resources / works 归属 users(id)，须在 users 插入之后（FK 生效）
-- v4（D-041）：diaries / resources / works 三表示例数据已清空，只保留表结构与基础数据（用户、配置、帖子等）
-- v5（D-043）：删 checkin_items / checkins / time_capsules / tree_holes 示例数据（表与开头 DELETE 保留）
-- v6（D-044）：取消发帖分区，帖子 tags 统一为 []；开头 DELETE 增 tool_shortcuts / attachments

INSERT INTO posts (id, author_id, title, content, tags, status, like_count, comment_count, favorite_count, view_count, created_at, updated_at, pinned) VALUES
  (1, 1, '自习室开放啦：这里是使用说明', '欢迎来到 Zelm Postgraduate Room。可以发帖记录进度、分享学习与生活，也可以在公共空间和大家交流。', '[]', 'visible', 2, 1, 1, 18, '2026-12-05 09:00:00', '2026-12-05 09:00:00', 0),
  (2, 2, '数学的复习节奏怎么安排', '最近在按章节过数学的复习全书，感觉一天一章有点赶，大家一般怎么安排呀？', '[]', 'visible', 1, 1, 1, 12, '2026-12-18 20:00:00', '2026-12-18 20:00:00', 0),
  (3, 3, '专业课今天终于把这一章看完了', '这一章的知识点、例题和课后题都顺了一遍，明天开始下一章，感觉踏实了不少。', '[]', 'visible', 1, 0, 0, 9, '2026-12-19 21:00:00', '2026-12-19 21:00:00', 0);

INSERT INTO comments (id, target_type, target_id, author_id, content, status, created_at, updated_at) VALUES
  (1, 'post', 1, 2, '看了说明，谢谢站长！', 'visible', '2026-12-05 10:00:00', '2026-12-05 10:00:00'),
  (2, 'post', 2, 4, '我是一天半章，晚上再过一遍错题，感觉稳一些。', 'visible', '2026-12-18 21:00:00', '2026-12-18 21:00:00');

INSERT INTO post_likes (id, post_id, user_id, created_at) VALUES
  (1, 1, 2, '2026-12-05 09:30:00'),
  (2, 1, 3, '2026-12-05 09:31:00'),
  (3, 2, 3, '2026-12-18 20:10:00'),
  (4, 3, 2, '2026-12-19 21:10:00');

INSERT INTO post_favorites (id, post_id, user_id, created_at) VALUES
  (1, 1, 2, '2026-12-05 09:35:00'),
  (2, 2, 4, '2026-12-18 21:10:00');

INSERT INTO friendships (id, user_a_id, user_b_id, created_at) VALUES
  (1, 2, 3, '2026-12-10 09:00:00'),
  (2, 2, 4, '2026-12-11 09:00:00'),
  (3, 1, 2, '2026-12-02 08:30:00'),
  (4, 1, 3, '2026-12-03 08:30:00'),
  (5, 1, 4, '2026-12-04 08:30:00');

INSERT INTO friend_requests (id, from_user_id, to_user_id, message, status, created_at, updated_at) VALUES
  (1, 3, 4, '一起加油，交个朋友吧。', 'pending', '2026-12-19 10:00:00', '2026-12-19 10:00:00'),
  (2, 2, 3, '一起复习 408 吧。', 'accepted', '2026-12-10 08:40:00', '2026-12-10 09:00:00');

INSERT INTO banned_users (id, user_id, target_user_id, reason, created_at, expires_at) VALUES
  (1, 2, 4, '示例：不想看到的帖子', '2026-12-15 09:00:00', NULL);

INSERT INTO conversations (id, created_by, last_message_id, last_message_at, created_at, updated_at, pair_key) VALUES
  (1, 2, 3, '2026-12-19 22:05:00', '2026-12-10 09:05:00', '2026-12-19 22:05:00', '2:3'),
  (2, 2, 4, '2026-12-19 22:10:00', '2026-12-11 09:05:00', '2026-12-19 22:10:00', '2:4');

INSERT INTO conversation_members (id, conversation_id, user_id, last_read_message_id, unread_count, joined_at) VALUES
  (1, 1, 2, 3, 0, '2026-12-10 09:05:00'),
  (2, 1, 3, 2, 1, '2026-12-10 09:05:00'),
  (3, 2, 2, 4, 0, '2026-12-11 09:05:00'),
  (4, 2, 4, 3, 1, '2026-12-11 09:05:00');

INSERT INTO messages (id, conversation_id, sender_id, body, type, created_at, read_at) VALUES
  (1, 1, 2, '今天 408 看到哪了？', 'text', '2026-12-19 21:50:00', '2026-12-19 21:55:00'),
  (2, 1, 3, '刚看完树，明天开始图。', 'text', '2026-12-19 21:56:00', '2026-12-19 21:57:00'),
  (3, 1, 3, '你统计学呢？', 'text', '2026-12-19 22:05:00', NULL),
  (4, 2, 4, '晚安，明天继续。', 'text', '2026-12-19 22:10:00', NULL);

INSERT INTO notifications (id, user_id, actor_id, type, title, content, link, is_read, created_at) VALUES
  (1, 4, 3, 'friend_request', '新的好友申请', '阿柚想加你为好友', '/community', 0, '2026-12-19 10:00:00'),
  (2, 3, 2, 'friend_accepted', '好友申请已通过', '你们已经成为好友', '/chat', 1, '2026-12-10 09:00:00'),
  (3, 3, 2, 'like', '收到一个赞', '阿柚赞了你的帖子', '/community/3', 0, '2026-12-19 21:10:00');

INSERT INTO badges (id, code, name, description, icon, condition_type, condition_value, sort_order) VALUES
  (1, 'first_post', '第一次发帖', '发布第一条帖子', '✏️', 'post_count', 1, 1),
  (2, 'liked_10', '收获 10 个赞', '你的帖子累计获得 10 个赞', '👍', 'like_received', 10, 2),
  (3, 'first_friend', '第一位好友', '通过好友申请建立一段友谊', '🤝', 'manual', 1, 3),
  (4, 'first_resource', '第一份资料', '在资料库添加第一份资料', '📚', 'manual', 1, 4),
  (5, 'first_work', '第一个项目作品', '发布第一个项目作品', '🧩', 'manual', 1, 5);

INSERT INTO user_badges (id, user_id, badge_id, awarded_at, awarded_by) VALUES
  (1, 2, 1, '2026-12-18 20:05:00', NULL),
  (2, 3, 1, '2026-12-19 21:05:00', NULL),
  (3, 2, 3, '2026-12-10 09:00:00', 1);

INSERT INTO announcements (id, title, content, pinned, active, author_id, created_at, updated_at) VALUES
  (1, '欢迎来到 Zelm Postgraduate Room', '这里可以记录日常、整理资料、分享项目作品，也可以和同学一起聊天交流。发帖与评论请友善理性。', 1, 0, 1, '2026-12-05 09:00:00', '2026-12-05 09:00:00'),
  (2, '考试季小提示', '天气转凉，记得添衣；每天进步一点点，已经很好啦。', 0, 0, 1, '2026-12-18 08:00:00', '2026-12-18 08:00:00');
