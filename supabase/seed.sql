-- Initial content: the copy, numbers and images the site shipped with before Supabase.
-- Images point at files already in /public, so the site looks identical after migrating.
-- Safe to run more than once (existing rows are left alone).

insert into public.hero_content (id, title, image_url, image_alt, primary_button_text, primary_button_link, secondary_button_text, secondary_button_link, trips_heading)
values (1, 'Your senior trip, made legendary.', '/photos/hero.jpg', 'Two students riding a jet ski through the spray',
        'Request a trip', '#request', 'Watch the film', 'https://www.instagram.com/reel/Df438OtIOud/', 'Leaving soon')
on conflict (id) do nothing;

insert into public.section_content (key, eyebrow, title, body, image_url, image_alt, inline_image_urls, cta_text, cta_link) values
  ('about', '01 · Who we are',
   'Senior trips {1} planned end to end {2} and remembered for years.',
   'Tripit is the trips side of MK Agency. We run the schedule, the buses, the rooms and the payments, so the class can just go.',
   '/photos/students.jpg', 'Smiling students taking a group photo on the last first day',
   array['/photos/fayoum-crowd.jpg', '/photos/sokhna-jetski.jpg'], null, null),
  ('destinations', '02 · Destinations', 'Where the class goes.',
   'Every spot is one we have run, with a camp, a resort or a boat we trust. Pick one, or ask for something new.',
   null, null, '{}', null, null),
  ('schools', '03 · For schools', '{count} schools trust us with their seniors.',
   'One school account, one planner and one payment page for every parent. You choose the trip, we run it.',
   '/photos/galala.jpg', null, '{}', 'Plan your school’s trip', '#request'),
  ('how_it_works', '04 · How it works', 'From hello to the coach.',
   'Four steps. One planner with you all the way.',
   null, null, '{}', 'Request a trip', '#request'),
  ('gallery', '05 · Past trips', 'Straight off the camera roll.',
   'There’s more where these came from.',
   null, null, '{}', 'Open the full gallery', 'https://www.instagram.com/tripit.eg/'),
  ('after_trip', '06 · After the trip', 'It does not end at the coach.', null, null, null, '{}', null, null),
  ('cta', null, 'Plan the trip they will talk about.', null, null, null, '{}', 'Request a trip', null)
on conflict (key) do nothing;

insert into public.statistics (key, value, suffix, label, short_label) values
  ('students', 4800, '', 'students travelled since 2021', 'students'),
  ('years',    5,    '', 'years on the road',             'years'),
  ('trips',    62,   '', 'trips run',                     'trips'),
  ('schools',  38,   '', 'partner schools',               'schools'),
  ('photos',   128,  '', 'photos',                        'photos'),
  ('films',    14,   '', 'films',                         'films')
on conflict (key) do nothing;

insert into public.trips (title, start_date, end_date, price_egp, image_url, image_alt, display_order)
select * from (values
  ('Fayoum Desert Escape', date '2027-03-12', date '2027-03-14', 14500, '/photos/fayoum-crowd.jpg', 'Students gathered on the Fayoum dunes', 1),
  ('Sokhna Yacht Weekend', date '2027-04-02', date '2027-04-04', 11800, '/photos/yacht.jpg',        'A student jumping off a yacht into the sea', 2),
  ('Ras Sudr Seniors',     date '2027-04-23', date '2027-04-25', 9900,  '/photos/jeep.jpg',         'A desert jeep on the sand at Ras Sudr', 3),
  ('Sokhna Sea Days',      date '2027-05-07', date '2027-05-08', 6400,  '/photos/banana.jpg',       'Students on a banana boat in Ain Sokhna', 4)
) as v(title, start_date, end_date, price_egp, image_url, image_alt, display_order)
where not exists (select 1 from public.trips);

insert into public.destinations (slug, name, blurb, from_price_egp, image_url, image_alt, display_order) values
  ('ain-sokhna', 'Ain Sokhna', 'Sea days, yachts and jet skis',    3100,  '/photos/sokhna-jetski.jpg', 'Two students riding a jet ski', 1),
  ('fayoum',     'Fayoum',     'Dunes, a lake and a night camp',   14500, '/photos/fayoum-dunes.jpg',  'Aerial view of cars lined up on the Fayoum dunes', 2),
  ('ras-sudr',   'Ras Sudr',   'A beach resort and a desert run',  9900,  '/photos/jeep.jpg',          'A desert jeep on the sand at Ras Sudr', 3),
  ('galala',     'Galala',     'A day on the mountain road',       2200,  '/photos/galala.jpg',        'A group of students posing at the Galala lookout', 4)
on conflict (slug) do nothing;

insert into public.partner_schools (name, display_order) values
  ('CES', 1), ('MES', 2), ('HAYAH', 3), ('Manhattan Elite', 4), ('Akhnaton', 5)
on conflict (name) do nothing;

insert into public.process_steps (title, body, display_order)
select * from (values
  ('Request',      'Tell us the school, the group size and the dates. A trip planner usually replies within 30 minutes.', 1),
  ('Plan',         'You get a quote with the full itinerary, the rooms and the transport. Change what you like.', 2),
  ('Pay in parts', 'Parents pay a deposit and then instalments through Ticket Tribe. Everyone sees every date.', 3),
  ('Go',           'We run the buses, the rooms and the days. You get the trip.', 4)
) as v(title, body, display_order)
where not exists (select 1 from public.process_steps);

insert into public.gallery_items (kind, image_url, alt_text, width, height, label, duration, link_url, display_order)
select * from (values
  ('photo', '/photos/sokhna-jetski.jpg',     'Two students on a jet ski',                      1219, 2160, 'Ain Sokhna', null,   null, 1),
  ('photo', '/photos/girls.jpg',             'Friends laughing together on the last first day', 1080, 720,  null,         null,   null, 2),
  ('photo', '/photos/fayoum-crowd.jpg',      'The whole group on the Fayoum dunes',            1438, 532,  null,         null,   null, 3),
  ('photo', '/photos/galala.jpg',            'Students posing at the Galala lookout',          1670, 1253, 'Galala',     null,   null, 4),
  ('film',  '/photos/yacht.jpg',             'Film: a jump off the yacht in Sokhna',           720,  1280, null,         '0:38', 'https://www.instagram.com/tripit.eg/reel/Df438OtIOud/', 5),
  ('photo', '/photos/fayoum-crowd-title.jpg','MES Fayoum 28 group photo',                      1438, 1080, 'Fayoum',     null,   null, 6),
  ('photo', '/photos/banana.jpg',            'Students on a banana boat',                      720,  540,  null,         null,   null, 7),
  ('film',  '/photos/film-beach.jpg',        'Film: a beach day in Sokhna',                    640,  1136, null,         '0:24', 'https://www.instagram.com/tripit.eg/reel/De7Rm0Yoyhd/', 8),
  ('film',  '/photos/jeep.jpg',              'Film: the desert run in Ras Sudr',               720,  1280, null,         '0:52', 'https://www.instagram.com/tripit.eg/reel/Df-CSgiIyK7/', 9),
  ('photo', '/photos/fayoum-dunes.jpg',      'The Fayoum dunes from above',                    1215, 2160, null,         null,   null, 10)
) as v(kind, image_url, alt_text, width, height, label, duration, link_url, display_order)
where not exists (select 1 from public.gallery_items);

insert into public.after_trip_cards (title, body, meta, image_url, image_alt, is_film, display_order)
select * from (values
  ('The photo album', 'Every moment from the trip, sorted by day and ready to download.',
   'Sorted by day · Full resolution · Shared with parents', '/photos/fayoum-crowd.jpg', 'A whole school group on the Fayoum dunes', false, 1),
  ('The aftermovie', 'A short film of your trip, cut by our team, to share and keep.',
   'Cut by our team · Made for sharing · Yours to keep', '/photos/sokhna-jetski.jpg', 'Two students on a jet ski', true, 2)
) as v(title, body, meta, image_url, image_alt, is_film, display_order)
where not exists (select 1 from public.after_trip_cards);
