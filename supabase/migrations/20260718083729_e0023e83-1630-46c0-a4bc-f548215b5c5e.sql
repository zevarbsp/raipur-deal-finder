
INSERT INTO public.categories (slug, name, vertical, icon, sort_order, is_active) VALUES
  ('electronics','Electronics','marketplace','laptop',10,true),
  ('fashion','Fashion','marketplace','shirt',20,true),
  ('home-kitchen','Home & Kitchen','marketplace','sofa',30,true),
  ('beauty','Beauty & Care','marketplace','sparkles',40,true),
  ('grocery','Grocery','marketplace','shopping-basket',50,true),
  ('books','Books & Stationery','marketplace','book',60,true),
  ('kids','Kids & Toys','marketplace','baby',70,true),
  ('sports','Sports & Outdoors','marketplace','dumbbell',80,true),
  ('home-services','Home Services','services','wrench',10,true),
  ('cleaning','Cleaning','services','sparkles',20,true),
  ('appliance-repair','Appliance Repair','services','settings',30,true),
  ('tutors','Tutors & Classes','services','graduation-cap',40,true),
  ('salon-at-home','Salon at Home','services','scissors',50,true),
  ('packers-movers','Packers & Movers','services','truck',60,true),
  ('photography','Photography','services','camera',70,true),
  ('event-planning','Event Planning','services','party-popper',80,true),
  ('buy','Buy','property','home',10,true),
  ('rent','Rent','property','key',20,true),
  ('pg-hostels','PG & Hostels','property','bed',30,true),
  ('commercial','Commercial','property','building-2',40,true),
  ('plots','Plots & Land','property','map',50,true),
  ('vehicles','Vehicles','rentals','car',10,true),
  ('equipment','Equipment','rentals','hammer',20,true),
  ('party-supplies','Party Supplies','rentals','party-popper',30,true),
  ('furniture','Furniture','rentals','armchair',40,true),
  ('used-electronics','Used Electronics','classifieds','laptop',10,true),
  ('used-vehicles','Used Vehicles','classifieds','car',20,true),
  ('used-furniture','Used Furniture','classifieds','sofa',30,true),
  ('used-fashion','Used Fashion','classifieds','shirt',40,true),
  ('used-other','Other','classifieds','package',90,true),
  ('full-time','Full-time','jobs','briefcase',10,true),
  ('part-time','Part-time','jobs','clock',20,true),
  ('internship','Internship','jobs','graduation-cap',30,true),
  ('remote','Remote','jobs','laptop',40,true),
  ('concerts','Concerts','events','music',10,true),
  ('workshops','Workshops','events','wrench',20,true),
  ('meetups','Meetups','events','users',30,true),
  ('festivals','Festivals','events','party-popper',40,true),
  ('sports-events','Sports','events','dumbbell',50,true),
  ('north-indian','North Indian','restaurants','utensils',10,true),
  ('south-indian','South Indian','restaurants','utensils',20,true),
  ('chinese','Chinese','restaurants','utensils',30,true),
  ('fast-food','Fast Food','restaurants','pizza',40,true),
  ('desserts','Desserts','restaurants','ice-cream',50,true),
  ('multicuisine','Multi-cuisine','restaurants','utensils',60,true)
ON CONFLICT (vertical, slug) DO NOTHING;

INSERT INTO public.areas (slug, name, city, sort_order, is_active) VALUES
  ('samta-colony','Samta Colony','raipur',90,true),
  ('mowa','Mowa','raipur',100,true),
  ('choubey-colony','Choubey Colony','raipur',110,true),
  ('kota','Kota','raipur',120,true),
  ('avanti-vihar','Avanti Vihar','raipur',130,true),
  ('sector-1-hbc','Sector 1 HBC','raipur',140,true),
  ('bhilai-road','Bhilai Road','raipur',150,true),
  ('amanaka','Amanaka','raipur',160,true),
  ('gudhiyari','Gudhiyari','raipur',170,true),
  ('daldal-seoni','Daldal Seoni','raipur',180,true),
  ('kharora','Kharora','raipur',190,true),
  ('saddu','Saddu','raipur',200,true)
ON CONFLICT (city, slug) DO NOTHING;

INSERT INTO public.merchants (slug, name, tagline, description, vertical, category_id, area_id, address, phone_e164, whatsapp_e164, status, is_published, is_verified, rating_avg, rating_count, facets) VALUES
  ('raipur-mega-mart','Raipur Mega Mart','Everyday essentials at honest prices','Raipur bazaar for electronics, fashion, home & grocery.','marketplace',
    (SELECT id FROM categories WHERE slug='electronics' AND vertical='marketplace'),
    (SELECT id FROM areas WHERE slug='pandri'),
    'Shop 12, Pandri Market, Raipur','+919111111101','+919111111101','approved',true,true,4.5,182,'{"seed":"demo"}'::jsonb),
  ('quickfix-services','QuickFix Home Services','Verified pros at your doorstep','AC service, plumbing, electrical, deep cleaning under one roof.','services',
    (SELECT id FROM categories WHERE slug='home-services' AND vertical='services'),
    (SELECT id FROM areas WHERE slug='shankar-nagar'),
    'Shankar Nagar Main Road, Raipur','+919111111102','+919111111102','approved',true,true,4.7,244,'{"seed":"demo"}'::jsonb),
  ('sharma-properties','Sharma Properties','Homes, plots & commercial in Raipur','RERA-registered property consultants since 2004.','property',
    (SELECT id FROM categories WHERE slug='buy' AND vertical='property'),
    (SELECT id FROM areas WHERE slug='civil-lines'),
    '1st Floor, Civil Lines, Raipur','+919111111103','+919111111103','approved',true,true,4.6,89,'{"seed":"demo","rera":"CG/07/2019/00123"}'::jsonb),
  ('city-rentals','City Rentals','Scooters, cars & equipment on rent','Daily & monthly rentals with insurance and doorstep delivery.','rentals',
    (SELECT id FROM categories WHERE slug='vehicles' AND vertical='rentals'),
    (SELECT id FROM areas WHERE slug='telibandha'),
    'Telibandha, Raipur','+919111111104','+919111111104','approved',true,true,4.4,156,'{"seed":"demo"}'::jsonb),
  ('spice-route','Spice Route Multicuisine','Legendary butter chicken & thalis','Multicuisine restaurant loved for its butter chicken since 1998.','restaurants',
    (SELECT id FROM categories WHERE slug='multicuisine' AND vertical='restaurants'),
    (SELECT id FROM areas WHERE slug='vip-road'),
    'VIP Road, Raipur','+919111111105','+919111111105','approved',true,true,4.6,412,'{"seed":"demo","cost_for_two":800,"veg":false}'::jsonb),
  ('cg-jobs-hub','CG Jobs Hub','Verified job board for Raipur','Curated openings across IT, sales, healthcare & manufacturing.','jobs',
    (SELECT id FROM categories WHERE slug='full-time' AND vertical='jobs'),
    (SELECT id FROM areas WHERE slug='devendra-nagar'),
    'Devendra Nagar, Raipur','+919111111106','+919111111106','approved',true,true,4.3,71,'{"seed":"demo"}'::jsonb),
  ('raipur-events-co','Raipur Events Co.','Concerts, workshops & meetups','Discover what is happening in Raipur this weekend.','events',
    (SELECT id FROM categories WHERE slug='concerts' AND vertical='events'),
    (SELECT id FROM areas WHERE slug='shankar-nagar'),
    'Shankar Nagar, Raipur','+919111111107','+919111111107','approved',true,true,4.5,54,'{"seed":"demo"}'::jsonb),
  ('bazaar-classifieds','Raipur Bazaar','Buy & sell locally, safely','Free classifieds for phones, cars, furniture and more across Raipur.','classifieds',
    (SELECT id FROM categories WHERE slug='used-electronics' AND vertical='classifieds'),
    (SELECT id FROM areas WHERE slug='pandri'),
    'Pandri, Raipur','+919111111108','+919111111108','approved',true,true,4.2,203,'{"seed":"demo"}'::jsonb)
ON CONFLICT (slug) DO NOTHING;

CREATE TYPE public.listing_type AS ENUM
  ('product','service','property','rental','classified','job','event','menu_item');

CREATE TABLE public.listings (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id   uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  slug          text NOT NULL UNIQUE,
  title         text NOT NULL,
  summary       text,
  description   text,
  type          public.listing_type NOT NULL,
  category_id   uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  area_id       uuid REFERENCES public.areas(id) ON DELETE SET NULL,
  price         numeric(12,2),
  price_unit    text,
  currency      text NOT NULL DEFAULT 'INR',
  original_price numeric(12,2),
  cover_image_url text,
  gallery       jsonb NOT NULL DEFAULT '[]'::jsonb,
  facets        jsonb NOT NULL DEFAULT '{}'::jsonb,
  status        public.merchant_status NOT NULL DEFAULT 'approved',
  is_published  boolean NOT NULL DEFAULT true,
  is_featured   boolean NOT NULL DEFAULT false,
  rating_avg    numeric(3,2) NOT NULL DEFAULT 0,
  rating_count  integer NOT NULL DEFAULT 0,
  view_count    integer NOT NULL DEFAULT 0,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  deleted_at    timestamptz
);
GRANT SELECT ON public.listings TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.listings TO authenticated;
GRANT ALL ON public.listings TO service_role;
ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public reads published listings" ON public.listings FOR SELECT
  USING (status='approved' AND is_published=true AND deleted_at IS NULL);
CREATE POLICY "Owners read own listings" ON public.listings FOR SELECT TO authenticated
  USING (EXISTS(SELECT 1 FROM public.merchants m WHERE m.id = listings.merchant_id AND m.owner_user_id = auth.uid()));
CREATE POLICY "Owners insert own listings" ON public.listings FOR INSERT TO authenticated
  WITH CHECK (EXISTS(SELECT 1 FROM public.merchants m WHERE m.id = listings.merchant_id AND m.owner_user_id = auth.uid()));
CREATE POLICY "Owners update own listings" ON public.listings FOR UPDATE TO authenticated
  USING (EXISTS(SELECT 1 FROM public.merchants m WHERE m.id = listings.merchant_id AND m.owner_user_id = auth.uid()))
  WITH CHECK (EXISTS(SELECT 1 FROM public.merchants m WHERE m.id = listings.merchant_id AND m.owner_user_id = auth.uid()));
CREATE POLICY "Owners delete own listings" ON public.listings FOR DELETE TO authenticated
  USING (EXISTS(SELECT 1 FROM public.merchants m WHERE m.id = listings.merchant_id AND m.owner_user_id = auth.uid()));
CREATE POLICY "Admins read all listings" ON public.listings FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'city_admin'));
CREATE POLICY "Admins update any listing" ON public.listings FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'city_admin'))
  WITH CHECK (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'city_admin'));
CREATE INDEX idx_listings_public ON public.listings (type, category_id, area_id)
  WHERE status='approved' AND is_published=true AND deleted_at IS NULL;
CREATE INDEX idx_listings_merchant ON public.listings(merchant_id);
CREATE INDEX idx_listings_search ON public.listings USING gin (to_tsvector('simple', coalesce(title,'') || ' ' || coalesce(summary,'')));
CREATE TRIGGER trg_listings_updated_at BEFORE UPDATE ON public.listings FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();

CREATE TABLE public.reviews (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id  uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  user_id      uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  rating       integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title        text,
  body         text,
  is_approved  boolean NOT NULL DEFAULT true,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE(merchant_id, user_id)
);
GRANT SELECT ON public.reviews TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.reviews TO authenticated;
GRANT ALL ON public.reviews TO service_role;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public reads approved reviews" ON public.reviews FOR SELECT USING (is_approved=true);
CREATE POLICY "Users read own reviews" ON public.reviews FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users insert own reviews" ON public.reviews FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users update own reviews" ON public.reviews FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users delete own reviews" ON public.reviews FOR DELETE TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Admins moderate reviews" ON public.reviews FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'city_admin'))
  WITH CHECK (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'city_admin'));
CREATE INDEX idx_reviews_merchant ON public.reviews(merchant_id) WHERE is_approved=true;
CREATE TRIGGER trg_reviews_updated_at BEFORE UPDATE ON public.reviews FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();

CREATE TABLE public.blog_posts (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug          text NOT NULL UNIQUE,
  title         text NOT NULL,
  excerpt       text,
  body          text NOT NULL,
  cover_image_url text,
  author_name   text NOT NULL DEFAULT 'Raipur Deal',
  category      text,
  tags          text[] NOT NULL DEFAULT '{}',
  is_published  boolean NOT NULL DEFAULT true,
  published_at  timestamptz NOT NULL DEFAULT now(),
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.blog_posts TO anon;
GRANT SELECT ON public.blog_posts TO authenticated;
GRANT ALL ON public.blog_posts TO service_role;
ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public reads published blog posts" ON public.blog_posts FOR SELECT USING (is_published=true);
CREATE POLICY "Admins manage blog" ON public.blog_posts FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'city_admin'))
  WITH CHECK (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'city_admin'));
CREATE INDEX idx_blog_published ON public.blog_posts(published_at DESC) WHERE is_published=true;
CREATE TRIGGER trg_blog_updated_at BEFORE UPDATE ON public.blog_posts FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();

CREATE TABLE public.wishlist (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, listing_id)
);
GRANT SELECT, INSERT, DELETE ON public.wishlist TO authenticated;
GRANT ALL ON public.wishlist TO service_role;
ALTER TABLE public.wishlist ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own wishlist" ON public.wishlist FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

INSERT INTO public.listings (merchant_id, slug, title, summary, description, type, category_id, price, original_price, price_unit, facets, is_featured)
SELECT
  (SELECT id FROM merchants WHERE slug='raipur-mega-mart'),
  'prod-' || lower(regexp_replace(title,'[^a-zA-Z0-9]+','-','g')) || '-' || substr(md5(title),1,4),
  title, summary, description,'product'::listing_type,
  (SELECT id FROM categories WHERE slug=cat AND vertical='marketplace'),
  price, orig,'each', jsonb_build_object('brand',brand,'seed','demo'), featured
FROM (VALUES
  ('Wireless Bluetooth Earbuds Pro','Deep bass, 24hr battery, IPX5','ANC-enabled TWS earbuds with charging case and Type-C.','electronics',1499::numeric,2999::numeric,'SoundMax',true),
  ('Smart LED TV 43 inch 4K','Ultra-HD Android TV with Netflix','43 inch 4K LED with Google TV, Dolby Audio, 3-year warranty.','electronics',24999,32999,'VuTech',true),
  ('Wi-Fi Router Dual Band','Fast, stable Wi-Fi for the whole home','AC1200 dual-band router, 4 antennas, mesh-ready.','electronics',1799,2499,'NetBeam',false),
  ('Mens Cotton Kurta Set','Festive-ready ethnic wear','Handloom cotton kurta with churidar, machine wash.','fashion',999,1599,'RaipurWeaves',true),
  ('Womens Chikankari Suit','Elegant Lucknowi chikankari','3-piece unstitched cotton suit, dupatta included.','fashion',1799,2499,'Aangan',false),
  ('Leather Wallet RFID Safe','Genuine leather, RFID safe','Bi-fold wallet with 8 card slots.','fashion',599,999,'CraftKart',false),
  ('Non-stick Cookware Set 5pc','Everyday cooking essentials','Induction-friendly, PFOA-free non-stick set.','home-kitchen',1899,2999,'ChefStar',true),
  ('Memory Foam Pillow','Restful sleep every night','Cervical support, breathable cover.','home-kitchen',699,1299,'DreamCo',false),
  ('Steel Water Bottle 1L','Keeps hot 12h / cold 24h','Double-wall vacuum insulated, leak-proof.','home-kitchen',499,799,'HydroSteel',false),
  ('Organic Vitamin C Face Serum','Brightening vitamin C','Paraben-free, dermatologist tested.','beauty',699,999,'NatureLab',false),
  ('Hair Dryer Salon Pro 2000W','Ionic tech, 3 heat settings','Foldable travel-friendly hair dryer.','beauty',1299,1999,'GlowUp',false),
  ('Basmati Rice 5kg Premium','Long-grain aged premium','Aged 12 months, aromatic long grains.','grocery',699,899,'DesiHarvest',false),
  ('Cold-Pressed Coconut Oil 1L','100 percent pure kachi ghani','Wooden-pressed edible & hair oil.','grocery',449,599,'PureNature',false),
  ('CBSE Class 10 Book Combo','NCERT + reference books','All-in-one CBSE class 10 syllabus set.','books',1499,1999,'ScholarPress',false),
  ('Ergonomic Office Chair','All-day back support','Mesh back, adjustable arms, 5-year warranty.','home-kitchen',6999,9999,'ErgoWorks',true),
  ('Kids Wooden Puzzle Set','Learn shapes & colors','Age 3+ non-toxic paint, 36 pieces.','kids',399,599,'PlayTree',false),
  ('Cricket Bat Kashmir Willow','Match-ready senior size','Grade 2 Kashmir willow, ready to play.','sports',1799,2499,'CricPro',false),
  ('Yoga Mat 6mm Non-slip','Non-slip, extra cushion','TPE eco-friendly mat with carry strap.','sports',799,1299,'FlexFit',false),
  ('Smartwatch Fit Pro AMOLED','Heart-rate, SpO2, notifications','1.4 inch AMOLED, 100+ sports modes, 7-day battery.','electronics',2499,4999,'PulseTech',true),
  ('Air Fryer 4.2L Digital','Healthy cooking without oil','Digital touch panel, 8 presets.','home-kitchen',4499,6999,'CrispKing',true)
) AS p(title,summary,description,cat,price,orig,brand,featured);

INSERT INTO public.listings (merchant_id, slug, title, summary, description, type, category_id, price, price_unit, facets)
SELECT
  (SELECT id FROM merchants WHERE slug='quickfix-services'),
  'svc-' || lower(regexp_replace(title,'[^a-zA-Z0-9]+','-','g')),
  title, summary, description,'service'::listing_type,
  (SELECT id FROM categories WHERE slug=cat AND vertical='services'),
  price, unit, jsonb_build_object('duration_min',dur,'seed','demo')
FROM (VALUES
  ('AC Service and Cleaning','Deep clean + gas check','Split/window AC service with foam-jet cleaning and gas top-up if needed.','appliance-repair',599::numeric,'per_visit',60),
  ('Plumbing at Home','Leaks, taps, drains, geysers','Certified plumber, 30-day service warranty.','home-services',299,'per_visit',45),
  ('Electrical Repair Service','Switches, fans, wiring','Licensed electrician, transparent pricing.','home-services',299,'per_visit',45),
  ('Full Home Deep Clean 2BHK','Kitchen, bath, floors, sofas','Chemical-free deep clean by trained team.','cleaning',2499,'each',240),
  ('Salon at Home for Women','Threading, waxing, facials','Certified beauticians with sealed products.','salon-at-home',699,'per_visit',90),
  ('Packers and Movers Intra-city','Local shifting made easy','Trained packers, GPS-tracked truck.','packers-movers',3999,'each',300),
  ('Pre-wedding Photography 1 Day','Candid + cinematic','Full-day couple shoot, 100+ edited photos.','photography',14999,'each',480),
  ('Home Tutor Class 6 to 10','Maths, Science, English','Verified graduate tutors, 3 classes/week.','tutors',3500,'per_month',60)
) AS s(title,summary,description,cat,price,unit,dur);

INSERT INTO public.listings (merchant_id, slug, title, summary, description, type, category_id, area_id, price, price_unit, facets, is_featured)
SELECT
  (SELECT id FROM merchants WHERE slug='sharma-properties'),
  'prop-' || lower(regexp_replace(title,'[^a-zA-Z0-9]+','-','g')),
  title, summary, description,'property'::listing_type,
  (SELECT id FROM categories WHERE slug=cat AND vertical='property'),
  (SELECT id FROM areas WHERE slug=area),
  price, unit,
  jsonb_build_object('bhk',bhk,'area_sqft',sqft,'furnishing',furnish,'seed','demo'), featured
FROM (VALUES
  ('3BHK Apartment for Sale in Shankar Nagar','Premium high-rise 1650 sqft','Spacious 3BHK on 8th floor with modular kitchen and covered parking.','buy','shankar-nagar',6500000::numeric,'each','3BHK',1650,'Semi-furnished',true),
  ('2BHK Furnished Flat for Rent Civil Lines','Furnished 1100 sqft','Ready-to-move furnished 2BHK, walking distance to Civil Lines Market.','rent','civil-lines',18000,'per_month','2BHK',1100,'Furnished',true),
  ('PG for Working Women near VIP Road','Twin sharing meals included','Safe & clean PG with meals, WiFi, laundry.','pg-hostels','vip-road',7500,'per_month','1RK',180,'Furnished',false),
  ('Commercial Shop on Fafadih Road','Ground floor 400 sqft','Rent-ready commercial shop in Raipur prime market area.','commercial','pandri',45000,'per_month','Shop',400,'Bare shell',false),
  ('Residential Plot in Kachna 2400 sqft','Corner approved layout','RERA approved corner plot in a fast-growing neighborhood.','plots','kachna',3600000,'each','Plot',2400,'-',false)
) AS p(title,summary,description,cat,area,price,unit,bhk,sqft,furnish,featured);

INSERT INTO public.listings (merchant_id, slug, title, summary, description, type, category_id, price, price_unit, facets)
SELECT
  (SELECT id FROM merchants WHERE slug='city-rentals'),
  'rent-' || lower(regexp_replace(title,'[^a-zA-Z0-9]+','-','g')),
  title, summary, description,'rental'::listing_type,
  (SELECT id FROM categories WHERE slug=cat AND vertical='rentals'),
  price, unit, jsonb_build_object('deposit',dep,'seed','demo')
FROM (VALUES
  ('Honda Activa 6G Scooter Rental','Daily rent unlimited km','Well-maintained scooter with helmet and insurance.','vehicles',350::numeric,'per_day',2000),
  ('Maruti Swift Dzire Self Drive','Sedan petrol AC','200 free km/day, additional Rs 8/km.','vehicles',1499,'per_day',5000),
  ('Party Tent Chair Set 50 pax','Tent chairs tables','White canopy tent with chairs, table, cutlery.','party-supplies',3999,'per_day',5000),
  ('Cordless Power Drill Combo','Cordless drill + bit set','Professional cordless drill kit, ideal for home use.','equipment',299,'per_day',2000),
  ('Bachelor Furniture Monthly Pack','Bed wardrobe study desk','Rent furniture set for bachelors, monthly plan.','furniture',1999,'per_month',6000)
) AS r(title,summary,description,cat,price,unit,dep);

INSERT INTO public.listings (merchant_id, slug, title, summary, description, type, category_id, area_id, price, price_unit, facets)
SELECT
  (SELECT id FROM merchants WHERE slug='bazaar-classifieds'),
  'cls-' || lower(regexp_replace(title,'[^a-zA-Z0-9]+','-','g')),
  title, summary, description,'classified'::listing_type,
  (SELECT id FROM categories WHERE slug=cat AND vertical='classifieds'),
  (SELECT id FROM areas WHERE slug=area),
  price,'each', jsonb_build_object('condition',cond,'seed','demo')
FROM (VALUES
  ('iPhone 12 128GB Used Blue','Excellent condition','Bought Feb 2022, 88% battery, box + charger.','used-electronics','shankar-nagar',34000::numeric,'Excellent'),
  ('Royal Enfield Classic 350 2021','12500 km single owner','Well maintained, insurance valid till 2026.','used-vehicles','vip-road',135000,'Very Good'),
  ('L-shaped Sofa Set 3 plus 2 Fabric','Barely 1 year old','Moving out sale, no damages.','used-furniture','civil-lines',18000,'Like New'),
  ('MacBook Air M1 8GB 256GB','Grey warranty until 2025','Personal use, no scratches, box available.','used-electronics','telibandha',58000,'Excellent'),
  ('Baby Stroller Pram Foldable','Foldable adjustable','Used only 4 months, sanitized.','used-other','pandri',3500,'Very Good')
) AS c(title,summary,description,cat,area,price,cond);

INSERT INTO public.listings (merchant_id, slug, title, summary, description, type, category_id, area_id, price, price_unit, facets)
SELECT
  (SELECT id FROM merchants WHERE slug='cg-jobs-hub'),
  'job-' || lower(regexp_replace(title,'[^a-zA-Z0-9]+','-','g')),
  title, summary, description,'job'::listing_type,
  (SELECT id FROM categories WHERE slug=cat AND vertical='jobs'),
  (SELECT id FROM areas WHERE slug=area),
  salary,'per_month',
  jsonb_build_object('company',company,'experience',exp,'seed','demo')
FROM (VALUES
  ('Front-desk Executive at Sunrise Hotels','Shankar Nagar','Handle guest check-ins, calls & bookings. Fluent English & Hindi.','full-time','shankar-nagar',22000::numeric,'Sunrise Hotels','0-2 yrs'),
  ('Sales Executive Real Estate','Sharma Properties','Meet clients, site visits, follow-ups. Two-wheeler required.','full-time','civil-lines',30000,'Sharma Properties','1-3 yrs'),
  ('Digital Marketing Intern Remote','6-month paid internship','SEO, social media, content. 6-month paid internship.','internship','samta-colony',12000,'GrowHive','0 yrs'),
  ('Full-Stack Developer React Node','Fintech startup','Build customer-facing dashboards. TypeScript, Postgres.','remote','shankar-nagar',75000,'FinLoop','2-5 yrs'),
  ('Delivery Partner Morning Shift','Own bike required','Own bike, morning shifts, weekly payouts.','part-time','pandri',18000,'FreshKart','0 yrs')
) AS j(title,summary,description,cat,area,salary,company,exp);

INSERT INTO public.listings (merchant_id, slug, title, summary, description, type, category_id, area_id, price, price_unit, facets, is_featured)
SELECT
  (SELECT id FROM merchants WHERE slug='raipur-events-co'),
  'evt-' || lower(regexp_replace(title,'[^a-zA-Z0-9]+','-','g')),
  title, summary, description,'event'::listing_type,
  (SELECT id FROM categories WHERE slug=cat AND vertical='events'),
  (SELECT id FROM areas WHERE slug=area),
  price,'each',
  jsonb_build_object('event_date',dt,'venue',venue,'seed','demo'), featured
FROM (VALUES
  ('Sunburn Arena feat DJ Kayan','A night of house and techno','Doors open at 8 PM. Age 18+.','concerts','shankar-nagar',799::numeric,'2026-08-14','Marine Drive Grounds',true),
  ('Startup Weekend Raipur','54-hour build sprint','Meet founders, mentors, investors. Ideation to demo in a weekend.','workshops','samta-colony',499,'2026-08-22','Atal Nagar Convention Centre',true),
  ('Chhattisgarh Food Festival','Local flavours under one roof','Regional cuisines, live cooking, chef meets.','festivals','vip-road',0,'2026-09-05','Nagar Nigam Ground',false),
  ('Photography Walk Old Raipur','Sunrise street photography','Guided walk covering old markets and temples. All levels welcome.','meetups','pandri',299,'2026-08-10','Sadar Bazaar',false),
  ('CG Cricket League Finals T20','T20 finals night','Watch the top 2 franchises battle for the trophy.','sports-events','telibandha',199,'2026-08-30','Shaheed Veer Narayan Singh Stadium',false)
) AS e(title,summary,description,cat,area,price,dt,venue,featured);

INSERT INTO public.blog_posts (slug, title, excerpt, body, category, tags, author_name) VALUES
('best-cafes-raipur-2026','10 Best Cafes in Raipur You Should Visit in 2026',
 'From cozy hidden spots in Civil Lines to bustling Shankar Nagar hangouts, here are our editor picks.',
 E'Raipur cafe scene has quietly grown into one of the best in central India. Whether you are meeting friends, working remotely, or just looking for a great cappuccino, this list has you covered.\n\n1. The Coffee Bean, Civil Lines - soulful espresso and quiet corners.\n2. Cafe Bloom, Shankar Nagar - Instagram-perfect brunches.\n3. Brew and Bites, VIP Road - students favourite study spot.\n\n...and seven more. Bookmark this guide!',
 'Food & Drink', ARRAY['cafes','food','raipur'], 'Ananya Sharma'),
('rent-vs-buy-raipur-property','Renting vs Buying in Raipur: What Makes Sense in 2026',
 'With interest rates cooling and inventory tight, here is a practical framework for making the decision.',
 E'The rent-vs-buy question depends on 3 things: your monthly rent-to-EMI ratio, how long you plan to stay, and price appreciation in your locality.\n\nIn Shankar Nagar, current rental yields are ~2.8%, meaning renting is cheaper if you plan to stay under 6 years. Civil Lines is different - resale values have risen 40% in 4 years.',
 'Property', ARRAY['property','rent','buy'], 'Rohit Verma'),
('raipur-street-food-guide','A Foodie Guide to Raipur Street Food',
 'Golgappa on Sadar, chowmein at MG Road, jalebi at Nayapara - a walking guide.',
 E'Start your evening at Sadar Bazaar for tangy golgappas, then head to MG Road for smoky chowmein at Manoj cart. End with hot jalebi at Nayapara legendary Ramji Halwai.\n\nBudget under Rs. 200 for two.',
 'Food & Drink', ARRAY['food','street-food'], 'Priya Sahu'),
('start-business-raipur','How to Start a Small Business in Raipur',
 'From Udyam registration to GST and local licensing - a first founder checklist.',
 E'Step 1: Udyam registration - free, online, 10 minutes.\nStep 2: GST if turnover > Rs. 20 lakh.\nStep 3: Trade licence from Nagar Nigam Raipur.\nStep 4: FSSAI if food business.\nStep 5: Open a current account.\n\nBonus: List your business free on Raipur Deal to reach thousands of local customers.',
 'Business', ARRAY['business','startup','raipur'], 'CA Manish Agarwal'),
('weekend-getaways-near-raipur','5 Perfect Weekend Getaways from Raipur',
 'Chitrakot Falls, Sirpur, Barnawapara - all within a 4-hour drive.',
 E'1. Chitrakot Falls - the Niagara of India is stunning in monsoon.\n2. Sirpur - ancient temples on the Mahanadi.\n3. Barnawapara Sanctuary - leopards, bison and quiet jungle lodges.\n4. Turturiya - riverside serenity.\n5. Kanger Valley - limestone caves.',
 'Travel', ARRAY['travel','weekend','raipur'], 'Anjali Deshmukh');
