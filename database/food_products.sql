--
-- PostgreSQL database dump
--

\restrict jdxHPKhYSSImTmsbO4ExpKtU2NBTyfR2G5mrjrLe7jz7EjNiT5sSqMqXdVjQyNT

-- Dumped from database version 18.6
-- Dumped by pg_dump version 18.6

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: app_users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.app_users (
    user_id integer NOT NULL,
    username character varying(50) NOT NULL,
    password_hash character varying(200) NOT NULL,
    full_name character varying(100),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: app_users_user_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.app_users_user_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: app_users_user_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.app_users_user_id_seq OWNED BY public.app_users.user_id;


--
-- Name: appointments_appointment_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.appointments_appointment_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: categories; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.categories (
    category_id integer NOT NULL,
    category_name character varying(50) NOT NULL,
    description character varying(200)
);


--
-- Name: categories_category_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.categories_category_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: categories_category_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.categories_category_id_seq OWNED BY public.categories.category_id;


--
-- Name: customers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.customers (
    customer_id integer NOT NULL,
    first_name character varying(50) NOT NULL,
    last_name character varying(50) NOT NULL,
    phone character varying(20) NOT NULL,
    email character varying(100),
    city character varying(50),
    registration_date date DEFAULT CURRENT_DATE
);


--
-- Name: customers_customer_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.customers_customer_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: customers_customer_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.customers_customer_id_seq OWNED BY public.customers.customer_id;


--
-- Name: doctors_doctor_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.doctors_doctor_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: employees; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.employees (
    employee_id integer NOT NULL,
    first_name character varying(50) NOT NULL,
    last_name character varying(50) NOT NULL,
    "position" character varying(50) NOT NULL,
    phone character varying(20),
    hire_date date DEFAULT CURRENT_DATE,
    salary numeric(10,2),
    CONSTRAINT employees_salary_check CHECK ((salary > (0)::numeric))
);


--
-- Name: employees_employee_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.employees_employee_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: employees_employee_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.employees_employee_id_seq OWNED BY public.employees.employee_id;


--
-- Name: order_items; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.order_items (
    order_item_id integer NOT NULL,
    order_id integer,
    product_id integer,
    quantity integer NOT NULL,
    price numeric(10,2) NOT NULL,
    CONSTRAINT order_items_price_check CHECK ((price > (0)::numeric)),
    CONSTRAINT order_items_quantity_check CHECK ((quantity > 0))
);


--
-- Name: order_items_order_item_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.order_items_order_item_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: order_items_order_item_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.order_items_order_item_id_seq OWNED BY public.order_items.order_item_id;


--
-- Name: orders; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.orders (
    order_id integer NOT NULL,
    customer_id integer,
    employee_id integer,
    order_date timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    status character varying(20) DEFAULT 'новый'::character varying,
    CONSTRAINT orders_status_check CHECK (((status)::text = ANY ((ARRAY['новый'::character varying, 'оплачен'::character varying, 'доставлен'::character varying, 'отменён'::character varying])::text[])))
);


--
-- Name: orders_order_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.orders_order_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: orders_order_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.orders_order_id_seq OWNED BY public.orders.order_id;


--
-- Name: patients_patient_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.patients_patient_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: payments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payments (
    payment_id integer NOT NULL,
    order_id integer,
    amount numeric(10,2) NOT NULL,
    payment_method character varying(20),
    payment_date timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT payments_amount_check CHECK ((amount > (0)::numeric)),
    CONSTRAINT payments_payment_method_check CHECK (((payment_method)::text = ANY ((ARRAY['наличные'::character varying, 'карта'::character varying, 'Kaspi QR'::character varying])::text[])))
);


--
-- Name: payments_payment_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.payments_payment_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: payments_payment_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.payments_payment_id_seq OWNED BY public.payments.payment_id;


--
-- Name: products; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.products (
    product_id integer NOT NULL,
    product_name character varying(100) NOT NULL,
    category_id integer,
    supplier_id integer,
    unit character varying(10) NOT NULL,
    price numeric(10,2) NOT NULL,
    stock_quantity integer DEFAULT 0,
    production_date date,
    expiry_date date,
    image_url character varying(500),
    CONSTRAINT products_check CHECK ((expiry_date >= production_date)),
    CONSTRAINT products_price_check CHECK ((price > (0)::numeric)),
    CONSTRAINT products_stock_quantity_check CHECK ((stock_quantity >= 0))
);


--
-- Name: products_product_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.products_product_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: products_product_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.products_product_id_seq OWNED BY public.products.product_id;


--
-- Name: suppliers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.suppliers (
    supplier_id integer NOT NULL,
    supplier_name character varying(100) NOT NULL,
    city character varying(50),
    phone character varying(20),
    email character varying(100)
);


--
-- Name: suppliers_supplier_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.suppliers_supplier_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: suppliers_supplier_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.suppliers_supplier_id_seq OWNED BY public.suppliers.supplier_id;


--
-- Name: app_users user_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.app_users ALTER COLUMN user_id SET DEFAULT nextval('public.app_users_user_id_seq'::regclass);


--
-- Name: categories category_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.categories ALTER COLUMN category_id SET DEFAULT nextval('public.categories_category_id_seq'::regclass);


--
-- Name: customers customer_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customers ALTER COLUMN customer_id SET DEFAULT nextval('public.customers_customer_id_seq'::regclass);


--
-- Name: employees employee_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employees ALTER COLUMN employee_id SET DEFAULT nextval('public.employees_employee_id_seq'::regclass);


--
-- Name: order_items order_item_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.order_items ALTER COLUMN order_item_id SET DEFAULT nextval('public.order_items_order_item_id_seq'::regclass);


--
-- Name: orders order_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.orders ALTER COLUMN order_id SET DEFAULT nextval('public.orders_order_id_seq'::regclass);


--
-- Name: payments payment_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments ALTER COLUMN payment_id SET DEFAULT nextval('public.payments_payment_id_seq'::regclass);


--
-- Name: products product_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products ALTER COLUMN product_id SET DEFAULT nextval('public.products_product_id_seq'::regclass);


--
-- Name: suppliers supplier_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.suppliers ALTER COLUMN supplier_id SET DEFAULT nextval('public.suppliers_supplier_id_seq'::regclass);


--
-- Data for Name: categories; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.categories (category_id, category_name, description) FROM stdin;
1	Молочные продукты	Молоко, кефир, сыр, творог, масло
2	Мясо и птица	Говядина, баранина, курица, конина
3	Хлеб и выпечка	Хлеб, лепёшки, булочки, торты
4	Овощи и фрукты	Свежие овощи, фрукты и зелень
5	Крупы и макароны	Рис, гречка, мука, макаронные изделия
6	Напитки	Вода, соки, чай, кофе
7	Кондитерские изделия	Шоколад, конфеты, печенье
8	Колбасы и деликатесы	Колбаса, казы, шужук, сосиски
9	Рыба и морепродукты	Свежая и замороженная рыба
10	Бакалея	Сахар, соль, масло растительное, специи
\.


--
-- Data for Name: customers; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.customers (customer_id, first_name, last_name, phone, email, city, registration_date) FROM stdin;
1	Жанна	Попова	+7 775 150 38 15	zhanna.popova1@mail.kz	Шымкент	2023-07-25
2	Арман	Ким	+7 702 684 49 81	arman.kim2@mail.kz	Атырау	2024-04-15
3	Сергей	Попов	+7 707 481 22 80	sergey.popov3@mail.kz	Астана	2023-12-31
4	Жансая	Петрова	+7 777 796 78 64	zhansaya.petrova4@mail.kz	Тараз	2024-03-06
5	Олжас	Есенов	+7 747 354 33 99	olzhas.esenov5@mail.kz	Караганда	2024-03-09
6	Мирас	Исмаилов	+7 777 996 53 67	miras.ismailov6@mail.kz	Костанай	2022-10-22
7	Аружан	Исмаилова	+7 775 268 53 29	aruzhan.ismailova7@mail.kz	Павлодар	2023-05-16
8	Ерасыл	Жумабаев	+7 771 448 98 54	erasyl.zhumabaev8@mail.kz	Усть-Каменогорск	2023-09-01
9	Томирис	Жумабаева	+7 702 376 70 99	tomiris.zhumabaeva9@mail.kz	Астана	2023-11-12
10	Кайрат	Омаров	+7 777 391 59 95	kayrat.omarov10@mail.kz	Алматы	2022-12-22
11	Мария	Иванова	+7 702 605 17 37	mariya.ivanova11@mail.kz	Актобе	2024-02-26
12	Руслан	Мухамедов	+7 775 992 73 20	ruslan.mukhamedov12@mail.kz	Усть-Каменогорск	2022-06-20
13	Асхат	Касымов	+7 775 984 80 45	askhat.kasymov13@mail.kz	Павлодар	2023-12-25
14	Екатерина	Смирнова	+7 705 184 32 29	ekaterina.smirnova14@mail.kz	Атырау	2022-08-26
15	Максим	Попов	+7 705 369 46 10	maksim.popov15@mail.kz	Павлодар	2022-05-30
16	Артём	Попов	+7 771 228 98 75	artem.popov16@mail.kz	Атырау	2023-09-25
17	Жанна	Тулегенова	+7 775 507 61 60	zhanna.tulegenova17@mail.kz	Усть-Каменогорск	2022-04-17
18	Жанна	Петрова	+7 702 313 66 30	zhanna.petrova18@mail.kz	Тараз	2022-04-23
19	Аружан	Ахметова	+7 705 649 22 56	aruzhan.akhmetova19@mail.kz	Алматы	2023-09-21
20	Тимур	Садыков	+7 775 252 91 42	timur.sadykov20@mail.kz	Костанай	2022-12-22
21	Данияр	Нурланов	+7 777 577 71 71	daniyar.nurlanov21@mail.kz	Астана	2022-11-16
22	Бауыржан	Байжанов	+7 747 590 98 30	bauyrzhan.bayzhanov22@mail.kz	Алматы	2023-06-13
23	Дмитрий	Есенов	+7 705 806 79 13	dmitriy.esenov23@mail.kz	Семей	2024-02-16
24	Жандос	Жумабаев	+7 747 630 56 31	zhandos.zhumabaev24@mail.kz	Караганда	2022-12-31
25	Аслан	Исмаилов	+7 771 751 38 88	aslan.ismailov25@mail.kz	Караганда	2024-04-10
26	Екатерина	Утепова	+7 707 304 76 73	ekaterina.utepova26@mail.kz	Актау	2022-12-31
27	Алихан	Абдуллаев	+7 777 365 34 98	alikhan.abdullaev27@mail.kz	Тараз	2023-09-12
28	Бауыржан	Есенов	+7 771 182 38 23	bauyrzhan.esenov28@mail.kz	Усть-Каменогорск	2022-08-21
29	Тимур	Сатпаев	+7 701 590 93 54	timur.satpaev29@mail.kz	Атырау	2024-03-29
30	Ерасыл	Нурланов	+7 775 901 35 71	erasyl.nurlanov30@mail.kz	Павлодар	2022-07-02
31	Анна	Жумабаева	+7 775 574 61 20	anna.zhumabaeva31@mail.kz	Шымкент	2024-01-13
32	Арман	Ахметов	+7 705 704 69 93	arman.akhmetov32@mail.kz	Костанай	2022-05-30
33	Айдана	Жаксылыкова	+7 771 259 80 80	aydana.zhaksylykova33@mail.kz	Алматы	2022-05-15
34	Бауыржан	Бекенов	+7 702 639 27 65	bauyrzhan.bekenov34@mail.kz	Караганда	2024-06-11
35	Мадина	Ахметова	+7 747 317 47 74	madina.akhmetova35@mail.kz	Костанай	2022-09-04
36	Алексей	Кузнецов	+7 705 162 55 68	aleksey.kuznetsov36@mail.kz	Костанай	2023-11-10
37	Гульнара	Кузнецова	+7 705 644 29 77	gulnara.kuznetsova37@mail.kz	Алматы	2023-06-07
38	Алия	Садыкова	+7 701 894 29 32	aliya.sadykova38@mail.kz	Усть-Каменогорск	2022-05-25
39	Аружан	Ким	+7 701 433 97 76	aruzhan.kim39@mail.kz	Семей	2023-06-28
40	Аслан	Нурланов	+7 701 354 34 45	aslan.nurlanov40@mail.kz	Астана	2022-02-13
41	Алексей	Ахметов	+7 702 553 51 88	aleksey.akhmetov41@mail.kz	Костанай	2023-06-02
42	Кайрат	Абдуллаев	+7 777 620 78 71	kayrat.abdullaev42@mail.kz	Караганда	2023-06-04
43	Динара	Ким	+7 707 960 67 27	dinara.kim43@mail.kz	Астана	2023-03-03
44	Азамат	Жумабаев	+7 707 538 19 37	azamat.zhumabaev44@mail.kz	Актобе	2023-11-17
45	Камила	Оспанова	+7 771 246 42 27	kamila.ospanova45@mail.kz	Караганда	2023-04-24
46	Аружан	Мухамедова	+7 777 266 95 38	aruzhan.mukhamedova46@mail.kz	Актау	2022-06-15
47	Дмитрий	Мухамедов	+7 771 531 35 55	dmitriy.mukhamedov47@mail.kz	Астана	2022-11-23
48	Айгерим	Байжанова	+7 777 551 12 59	aygerim.bayzhanova48@mail.kz	Семей	2022-12-06
49	Гульнара	Жумабаева	+7 702 907 39 23	gulnara.zhumabaeva49@mail.kz	Актобе	2022-03-28
50	Аслан	Иванов	+7 747 873 26 64	aslan.ivanov50@mail.kz	Атырау	2024-05-19
51	Динара	Мухамедова	+7 705 649 75 83	dinara.mukhamedova51@mail.kz	Актау	2023-05-22
52	Асхат	Сериков	+7 705 535 19 44	askhat.serikov52@mail.kz	Атырау	2022-01-18
53	Асхат	Жумабаев	+7 707 168 43 25	askhat.zhumabaev53@mail.kz	Алматы	2023-04-10
54	Алексей	Кузнецов	+7 747 736 26 15	aleksey.kuznetsov54@mail.kz	Актау	2023-06-24
55	Данияр	Иванов	+7 747 151 33 35	daniyar.ivanov55@mail.kz	Атырау	2022-11-16
56	Аслан	Петров	+7 747 556 74 96	aslan.petrov56@mail.kz	Актобе	2022-07-02
57	Алихан	Абдуллаев	+7 701 115 12 74	alikhan.abdullaev57@mail.kz	Караганда	2023-07-19
58	Руслан	Тулегенов	+7 702 774 93 65	ruslan.tulegenov58@mail.kz	Усть-Каменогорск	2023-11-04
59	Санжар	Исмаилов	+7 747 804 37 39	sanzhar.ismailov59@mail.kz	Караганда	2022-12-17
60	Камила	Мухамедова	+7 771 155 26 11	kamila.mukhamedova60@mail.kz	Атырау	2022-03-14
61	Динара	Кузнецова	+7 705 156 20 95	dinara.kuznetsova61@mail.kz	Павлодар	2024-05-11
62	Асель	Садыкова	+7 707 809 47 15	asel.sadykova62@mail.kz	Шымкент	2023-04-16
63	Олжас	Ахметов	+7 747 472 52 80	olzhas.akhmetov63@mail.kz	Караганда	2022-11-28
64	Мирас	Петров	+7 771 287 10 52	miras.petrov64@mail.kz	Астана	2023-01-26
65	Дмитрий	Бекенов	+7 707 354 74 10	dmitriy.bekenov65@mail.kz	Актобе	2022-04-04
66	Камила	Мухамедова	+7 701 503 12 48	kamila.mukhamedova66@mail.kz	Атырау	2022-11-08
67	Сергей	Исмаилов	+7 705 773 86 59	sergey.ismailov67@mail.kz	Тараз	2024-02-22
68	Айдана	Касымова	+7 747 841 89 92	aydana.kasymova68@mail.kz	Алматы	2022-05-29
69	Гульнара	Бекенова	+7 775 851 99 74	gulnara.bekenova69@mail.kz	Семей	2022-05-23
70	Карина	Ахметова	+7 707 187 13 15	karina.akhmetova70@mail.kz	Атырау	2022-05-17
71	Данияр	Мухамедов	+7 777 671 16 90	daniyar.mukhamedov71@mail.kz	Атырау	2022-01-20
72	Руслан	Сатпаев	+7 747 103 68 18	ruslan.satpaev72@mail.kz	Семей	2024-02-06
73	Дана	Жаксылыкова	+7 702 863 70 42	dana.zhaksylykova73@mail.kz	Астана	2024-04-08
74	Сабина	Утепова	+7 707 336 93 68	sabina.utepova74@mail.kz	Павлодар	2023-05-21
75	Ерасыл	Омаров	+7 701 731 90 92	erasyl.omarov75@mail.kz	Астана	2022-07-23
76	Анна	Абдуллаева	+7 747 736 82 27	anna.abdullaeva76@mail.kz	Усть-Каменогорск	2022-01-13
77	Асхат	Жаксылыков	+7 702 808 37 96	askhat.zhaksylykov77@mail.kz	Актобе	2023-05-17
78	Асель	Тулегенова	+7 777 577 25 80	asel.tulegenova78@mail.kz	Актобе	2022-07-24
79	Айдана	Ахметова	+7 747 569 19 74	aydana.akhmetova79@mail.kz	Актобе	2023-04-06
80	Тимур	Жумабаев	+7 702 245 77 43	timur.zhumabaev80@mail.kz	Шымкент	2023-01-04
81	Гульнара	Абдуллаева	+7 702 820 56 39	gulnara.abdullaeva81@mail.kz	Усть-Каменогорск	2023-05-25
82	Бекзат	Ахметов	+7 777 797 67 61	bekzat.akhmetov82@mail.kz	Актау	2022-11-06
83	Дамир	Мухамедов	+7 771 223 52 10	damir.mukhamedov83@mail.kz	Тараз	2022-11-29
84	Аружан	Петрова	+7 701 857 47 42	aruzhan.petrova84@mail.kz	Астана	2023-01-17
85	Сергей	Жумабаев	+7 771 538 45 16	sergey.zhumabaev85@mail.kz	Астана	2022-10-15
86	Ерасыл	Омаров	+7 705 355 44 65	erasyl.omarov86@mail.kz	Тараз	2023-06-08
87	Дамир	Кузнецов	+7 701 931 90 61	damir.kuznetsov87@mail.kz	Семей	2024-06-15
88	Бауыржан	Жумабаев	+7 701 849 62 67	bauyrzhan.zhumabaev88@mail.kz	Шымкент	2023-09-22
89	Асель	Сатпаева	+7 701 663 26 31	asel.satpaeva89@mail.kz	Павлодар	2023-04-29
90	Мирас	Абдуллаев	+7 747 515 93 40	miras.abdullaev90@mail.kz	Усть-Каменогорск	2022-11-05
91	Екатерина	Нурланова	+7 705 758 30 19	ekaterina.nurlanova91@mail.kz	Семей	2022-08-01
92	Айдана	Ким	+7 707 563 52 67	aydana.kim92@mail.kz	Шымкент	2023-03-14
93	Руслан	Жумабаев	+7 705 450 81 21	ruslan.zhumabaev93@mail.kz	Караганда	2022-11-23
94	Сергей	Петров	+7 701 867 62 59	sergey.petrov94@mail.kz	Актау	2023-02-28
95	Санжар	Абдуллаев	+7 771 870 17 73	sanzhar.abdullaev95@mail.kz	Костанай	2022-10-12
96	Камила	Жаксылыкова	+7 707 194 44 41	kamila.zhaksylykova96@mail.kz	Павлодар	2023-01-29
97	Ольга	Омарова	+7 701 230 14 64	olga.omarova97@mail.kz	Усть-Каменогорск	2023-12-28
98	Айдана	Ахметова	+7 702 500 77 69	aydana.akhmetova98@mail.kz	Караганда	2023-04-05
99	Сабина	Касымова	+7 705 634 97 23	sabina.kasymova99@mail.kz	Актау	2024-04-25
100	Томирис	Жумабаева	+7 701 101 26 39	tomiris.zhumabaeva100@mail.kz	Алматы	2023-08-07
101	рома	кома	+7 786 565 68 76	roma.kamalov0707@gmail.com	алматы	2026-09-30
\.


--
-- Data for Name: employees; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.employees (employee_id, first_name, last_name, "position", phone, hire_date, salary) FROM stdin;
1	Арман	Ахметов	Директор	+7 701 101 29 60	2020-11-08	650000.00
2	Дана	Серикова	Администратор	+7 701 102 16 19	2022-09-09	380000.00
3	Тимур	Касымов	Продавец-кассир	+7 701 103 78 22	2023-08-23	280000.00
4	Алия	Омарова	Продавец-кассир	+7 701 104 84 17	2021-02-01	280000.00
5	Руслан	Петров	Продавец-кассир	+7 701 105 37 14	2021-11-19	280000.00
6	Мадина	Есенова	Кассир	+7 701 106 65 63	2019-07-10	260000.00
7	Ерлан	Байжанов	Кладовщик	+7 701 107 40 21	2019-06-07	250000.00
8	Камила	Ким	Менеджер доставки	+7 701 108 64 17	2022-02-16	320000.00
9	Сергей	Кузнецов	Товаровед	+7 701 109 82 25	2023-09-04	330000.00
10	Асель	Тулегенова	Бухгалтер	+7 701 110 90 90	2020-04-16	400000.00
\.


--
-- Data for Name: order_items; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.order_items (order_item_id, order_id, product_id, quantity, price) FROM stdin;
1	1	43	3	8000.00
2	1	24	4	950.00
3	2	36	3	750.00
4	2	14	5	250.00
5	2	19	1	250.00
6	2	28	3	900.00
7	2	22	3	900.00
8	2	47	3	4200.00
9	3	26	2	850.00
10	3	22	4	900.00
11	3	33	1	1900.00
12	3	18	3	4500.00
13	3	23	2	800.00
14	4	46	1	2300.00
15	4	20	1	200.00
16	4	9	4	4900.00
17	4	38	5	850.00
18	5	35	1	600.00
19	5	37	1	4200.00
20	5	4	1	1300.00
21	5	26	2	850.00
22	5	20	4	200.00
23	6	50	4	950.00
24	6	43	5	8000.00
25	6	4	2	1300.00
26	6	33	5	1900.00
27	6	35	1	600.00
28	6	40	2	2200.00
29	7	43	4	8000.00
30	7	41	2	3600.00
31	8	43	1	8000.00
32	8	12	4	5500.00
33	9	42	3	9500.00
34	9	1	2	650.00
35	10	36	2	750.00
36	10	46	4	2300.00
37	10	17	1	280.00
38	10	20	3	200.00
39	11	28	5	900.00
40	11	37	1	4200.00
41	12	37	4	4200.00
42	12	34	5	3900.00
43	12	3	4	900.00
44	12	8	4	5200.00
45	12	50	1	950.00
46	13	44	5	2900.00
47	13	25	5	1100.00
48	14	31	5	350.00
49	14	50	1	950.00
50	14	27	1	700.00
51	15	14	1	250.00
52	15	10	1	1900.00
53	15	41	1	3600.00
54	15	1	1	650.00
55	15	28	2	900.00
56	16	9	1	4900.00
57	16	31	3	350.00
58	17	16	2	200.00
59	17	29	1	450.00
60	17	47	3	4200.00
61	17	12	5	5500.00
62	17	4	4	1300.00
63	17	24	4	950.00
64	18	4	1	1300.00
65	18	46	1	2300.00
66	18	3	5	900.00
67	18	1	1	650.00
68	19	20	5	200.00
69	19	47	1	4200.00
70	19	39	3	650.00
71	19	11	3	2800.00
72	19	32	5	750.00
73	20	31	3	350.00
74	20	44	2	2900.00
75	20	11	4	2800.00
76	20	10	4	1900.00
77	20	8	4	5200.00
78	21	18	3	4500.00
79	21	49	1	550.00
80	21	37	5	4200.00
81	21	22	5	900.00
82	21	19	3	250.00
83	22	47	4	4200.00
84	22	1	2	650.00
85	22	10	4	1900.00
86	22	39	4	650.00
87	22	20	4	200.00
88	22	38	5	850.00
89	23	29	1	450.00
90	23	19	3	250.00
91	23	45	3	5200.00
92	24	28	1	900.00
93	24	11	3	2800.00
94	24	38	2	850.00
95	24	49	5	550.00
96	25	18	4	4500.00
97	25	36	3	750.00
98	25	44	5	2900.00
99	26	35	4	600.00
100	26	36	4	750.00
101	27	49	3	550.00
102	27	47	5	4200.00
103	27	15	1	300.00
104	28	30	1	500.00
105	28	46	4	2300.00
106	28	14	4	250.00
107	28	17	5	280.00
108	28	38	1	850.00
109	29	23	3	800.00
110	29	5	5	4800.00
111	29	15	3	300.00
112	29	26	4	850.00
113	29	38	5	850.00
114	29	34	5	3900.00
115	30	13	2	3800.00
116	30	14	3	250.00
117	30	6	3	1600.00
118	31	37	1	4200.00
119	31	23	4	800.00
120	31	26	3	850.00
121	31	34	1	3900.00
122	31	10	3	1900.00
123	31	16	4	200.00
124	32	10	5	1900.00
125	32	21	1	220.00
126	33	18	1	4500.00
127	33	34	1	3900.00
128	33	39	2	650.00
129	33	2	5	700.00
130	34	38	3	850.00
131	34	37	4	4200.00
132	34	14	1	250.00
133	34	17	4	280.00
134	34	50	5	950.00
135	35	9	4	4900.00
136	35	17	1	280.00
137	35	3	1	900.00
138	35	22	1	900.00
139	35	13	1	3800.00
140	35	12	5	5500.00
141	36	46	5	2300.00
142	36	30	4	500.00
143	36	32	1	750.00
144	36	5	1	4800.00
145	37	21	1	220.00
146	37	37	5	4200.00
147	37	15	4	300.00
148	37	42	2	9500.00
149	38	11	2	2800.00
150	38	24	1	950.00
151	38	16	3	200.00
152	38	47	3	4200.00
153	38	15	1	300.00
154	39	2	4	700.00
155	39	4	1	1300.00
156	39	17	1	280.00
157	39	33	2	1900.00
158	39	46	3	2300.00
159	39	42	1	9500.00
160	40	44	5	2900.00
161	40	48	5	2000.00
162	40	20	4	200.00
163	41	31	3	350.00
164	41	21	3	220.00
165	42	8	4	5200.00
166	42	24	2	950.00
167	42	31	2	350.00
168	42	25	1	1100.00
169	42	11	4	2800.00
170	43	3	1	900.00
171	43	11	5	2800.00
172	43	15	3	300.00
173	44	50	4	950.00
174	44	29	1	450.00
175	44	7	1	600.00
176	45	22	3	900.00
177	45	21	2	220.00
178	45	15	3	300.00
179	45	31	2	350.00
180	45	8	1	5200.00
181	46	46	2	2300.00
182	46	29	4	450.00
183	46	36	2	750.00
184	47	27	3	700.00
185	47	16	5	200.00
186	47	10	3	1900.00
187	47	2	3	700.00
188	48	17	3	280.00
189	48	32	4	750.00
190	48	7	4	600.00
191	49	10	1	1900.00
192	49	33	2	1900.00
193	50	31	4	350.00
194	50	19	3	250.00
195	50	8	2	5200.00
196	50	17	2	280.00
197	50	13	1	3800.00
198	50	24	4	950.00
199	51	27	3	700.00
200	51	11	2	2800.00
201	51	4	1	1300.00
202	51	47	4	4200.00
203	52	22	3	900.00
204	52	33	2	1900.00
205	52	9	3	4900.00
206	52	29	4	450.00
207	52	1	1	650.00
208	52	34	4	3900.00
209	53	18	2	4500.00
210	53	37	2	4200.00
211	53	12	5	5500.00
212	54	46	5	2300.00
213	54	12	1	5500.00
214	54	13	1	3800.00
215	55	47	5	4200.00
216	55	32	2	750.00
217	55	18	5	4500.00
218	55	12	3	5500.00
219	55	14	2	250.00
220	55	9	1	4900.00
221	56	45	5	5200.00
222	56	47	4	4200.00
223	57	34	3	3900.00
224	57	23	3	800.00
225	58	6	2	1600.00
226	58	1	3	650.00
227	58	27	2	700.00
228	58	49	2	550.00
229	58	31	5	350.00
230	59	3	5	900.00
231	59	11	5	2800.00
232	59	45	1	5200.00
233	59	24	3	950.00
234	60	29	3	450.00
235	60	34	4	3900.00
236	60	5	5	4800.00
237	60	8	1	5200.00
238	60	23	3	800.00
239	60	16	1	200.00
240	61	29	2	450.00
241	61	33	1	1900.00
242	61	2	2	700.00
243	61	34	1	3900.00
244	61	35	2	600.00
245	62	12	1	5500.00
246	62	11	1	2800.00
247	62	7	1	600.00
248	62	20	2	200.00
249	62	17	3	280.00
250	62	36	1	750.00
251	63	41	4	3600.00
252	63	37	1	4200.00
253	63	30	3	500.00
254	63	34	1	3900.00
255	63	16	2	200.00
256	63	45	1	5200.00
257	64	8	5	5200.00
258	64	30	3	500.00
259	64	32	1	750.00
260	64	38	1	850.00
261	65	26	5	850.00
262	65	9	5	4900.00
263	66	15	5	300.00
264	66	10	4	1900.00
265	66	43	4	8000.00
266	67	2	4	700.00
267	67	41	5	3600.00
268	67	25	5	1100.00
269	68	3	2	900.00
270	68	26	3	850.00
271	68	4	4	1300.00
272	68	24	5	950.00
273	68	22	3	900.00
274	68	49	4	550.00
275	69	4	2	1300.00
276	69	21	4	220.00
277	69	34	1	3900.00
278	69	10	3	1900.00
279	69	44	1	2900.00
280	69	23	5	800.00
281	70	5	2	4800.00
282	70	21	5	220.00
283	70	28	1	900.00
284	71	9	4	4900.00
285	71	27	1	700.00
286	71	26	1	850.00
287	72	42	3	9500.00
288	72	40	5	2200.00
289	73	41	1	3600.00
290	73	35	3	600.00
291	73	3	1	900.00
292	73	40	5	2200.00
293	74	28	1	900.00
294	74	16	3	200.00
295	75	20	2	200.00
296	75	23	1	800.00
297	76	39	3	650.00
298	76	33	1	1900.00
299	77	38	5	850.00
300	77	35	2	600.00
301	77	10	3	1900.00
302	77	29	4	450.00
303	77	8	5	5200.00
304	78	18	5	4500.00
305	78	16	3	200.00
306	78	48	4	2000.00
307	78	6	5	1600.00
308	79	15	4	300.00
309	79	42	5	9500.00
310	79	25	3	1100.00
311	79	13	5	3800.00
312	79	36	4	750.00
313	79	24	4	950.00
314	80	2	2	700.00
315	80	16	5	200.00
316	80	22	5	900.00
317	80	15	4	300.00
318	81	26	5	850.00
319	81	1	3	650.00
320	81	23	4	800.00
321	81	11	3	2800.00
322	81	16	3	200.00
323	81	21	2	220.00
324	82	4	5	1300.00
325	82	50	1	950.00
326	82	2	5	700.00
327	82	11	3	2800.00
328	83	43	3	8000.00
329	83	4	1	1300.00
330	83	34	5	3900.00
331	83	25	2	1100.00
332	83	29	2	450.00
333	84	22	2	900.00
334	84	43	5	8000.00
335	84	23	5	800.00
336	84	9	3	4900.00
337	84	44	5	2900.00
338	85	48	4	2000.00
339	85	49	3	550.00
340	86	27	4	700.00
341	86	7	5	600.00
342	86	1	5	650.00
343	87	32	5	750.00
344	87	26	2	850.00
345	88	18	4	4500.00
346	88	40	4	2200.00
347	88	39	3	650.00
348	88	8	3	5200.00
349	88	25	3	1100.00
350	89	26	4	850.00
351	89	34	3	3900.00
352	89	36	1	750.00
353	89	39	4	650.00
354	90	29	4	450.00
355	90	20	5	200.00
356	90	12	4	5500.00
357	90	35	5	600.00
358	90	10	2	1900.00
359	91	22	5	900.00
360	91	21	2	220.00
361	92	14	1	250.00
362	92	28	3	900.00
363	92	1	5	650.00
364	92	2	4	700.00
365	93	35	4	600.00
366	93	50	5	950.00
367	93	20	5	200.00
368	93	40	4	2200.00
369	94	30	3	500.00
370	94	23	4	800.00
371	94	3	1	900.00
372	94	39	1	650.00
373	94	44	5	2900.00
374	95	7	5	600.00
375	95	27	4	700.00
376	95	24	5	950.00
377	96	10	5	1900.00
378	96	13	5	3800.00
379	96	27	3	700.00
380	96	32	5	750.00
381	96	26	1	850.00
382	96	29	2	450.00
383	97	21	5	220.00
384	97	24	2	950.00
385	97	5	1	4800.00
386	97	20	3	200.00
387	98	33	5	1900.00
388	98	27	3	700.00
389	98	41	5	3600.00
390	98	11	2	2800.00
391	99	13	5	3800.00
392	99	27	1	700.00
393	99	12	3	5500.00
394	99	4	5	1300.00
395	99	41	1	3600.00
396	99	37	4	4200.00
397	100	1	5	650.00
398	100	20	1	200.00
399	101	26	1	850.00
400	101	7	2	600.00
401	101	38	2	850.00
402	101	1	4	650.00
403	102	37	5	4200.00
404	102	18	2	4500.00
405	102	42	4	9500.00
406	102	35	5	600.00
407	102	33	1	1900.00
408	102	10	2	1900.00
409	103	34	1	3900.00
410	103	49	1	550.00
411	103	33	1	1900.00
412	104	11	4	2800.00
413	104	34	4	3900.00
414	105	28	3	900.00
415	105	4	2	1300.00
416	105	42	2	9500.00
417	105	1	3	650.00
418	105	44	3	2900.00
419	105	38	2	850.00
420	106	18	1	4500.00
421	106	41	5	3600.00
422	107	23	4	800.00
423	107	13	5	3800.00
424	108	2	1	700.00
425	108	4	4	1300.00
426	108	15	1	300.00
427	108	26	5	850.00
428	108	38	2	850.00
429	109	15	5	300.00
430	109	3	2	900.00
431	109	11	3	2800.00
432	110	30	4	500.00
433	110	20	5	200.00
434	111	32	4	750.00
435	111	5	5	4800.00
436	111	16	2	200.00
437	111	44	4	2900.00
438	112	26	2	850.00
439	112	46	1	2300.00
440	112	32	2	750.00
441	112	2	2	700.00
442	113	25	4	1100.00
443	113	12	5	5500.00
444	113	1	3	650.00
445	113	19	1	250.00
446	114	35	1	600.00
447	114	25	1	1100.00
448	114	22	4	900.00
449	114	26	3	850.00
450	115	16	2	200.00
451	115	25	4	1100.00
452	115	13	1	3800.00
453	115	30	3	500.00
454	115	19	1	250.00
455	115	23	3	800.00
456	116	16	1	200.00
457	116	46	2	2300.00
458	116	9	3	4900.00
459	117	9	3	4900.00
460	117	36	3	750.00
461	117	29	2	450.00
462	117	30	4	500.00
463	117	16	4	200.00
464	117	11	5	2800.00
465	118	20	2	200.00
466	118	31	2	350.00
467	118	33	4	1900.00
468	119	46	4	2300.00
469	119	17	5	280.00
470	119	39	3	650.00
471	120	16	1	200.00
472	120	26	5	850.00
473	120	39	1	650.00
474	120	33	5	1900.00
475	120	14	3	250.00
476	120	9	4	4900.00
477	121	43	5	8000.00
478	121	46	2	2300.00
479	122	1	2	650.00
480	122	25	2	1100.00
481	122	46	3	2300.00
482	122	6	2	1600.00
483	123	5	3	4800.00
484	123	36	5	750.00
485	124	13	1	3800.00
486	124	5	2	4800.00
487	124	46	3	2300.00
488	124	20	2	200.00
489	125	19	2	250.00
490	125	23	3	800.00
491	125	26	2	850.00
492	125	30	1	500.00
493	125	50	3	950.00
494	126	27	4	700.00
495	126	2	2	700.00
496	126	43	4	8000.00
497	126	46	3	2300.00
498	127	12	1	5500.00
499	127	19	3	250.00
500	128	47	1	4200.00
501	128	15	5	300.00
502	128	46	2	2300.00
503	128	44	4	2900.00
504	128	3	2	900.00
505	128	26	3	850.00
506	129	25	5	1100.00
507	129	48	3	2000.00
508	129	3	2	900.00
509	130	15	4	300.00
510	130	37	5	4200.00
511	130	32	3	750.00
512	130	46	1	2300.00
513	130	34	1	3900.00
514	130	17	3	280.00
515	131	38	1	850.00
516	131	39	2	650.00
517	132	3	2	900.00
518	132	21	3	220.00
519	133	27	4	700.00
520	133	45	5	5200.00
521	134	18	3	4500.00
522	134	34	4	3900.00
523	134	6	4	1600.00
524	135	45	4	5200.00
525	135	33	5	1900.00
526	135	48	1	2000.00
527	135	41	2	3600.00
528	136	44	2	2900.00
529	136	33	1	1900.00
530	136	50	5	950.00
531	136	9	3	4900.00
532	136	32	2	750.00
533	137	11	1	2800.00
534	137	41	2	3600.00
535	137	16	3	200.00
536	137	35	3	600.00
537	137	17	4	280.00
538	137	48	1	2000.00
539	138	41	2	3600.00
540	138	20	4	200.00
541	138	9	4	4900.00
542	139	46	5	2300.00
543	139	16	4	200.00
544	139	1	2	650.00
545	140	45	2	5200.00
546	140	20	5	200.00
547	140	9	5	4900.00
548	140	46	2	2300.00
549	141	41	2	3600.00
550	141	8	2	5200.00
551	141	36	5	750.00
552	141	28	4	900.00
553	142	14	3	250.00
554	142	8	4	5200.00
555	142	45	2	5200.00
556	142	19	1	250.00
557	142	1	1	650.00
558	143	20	3	200.00
559	143	13	4	3800.00
560	143	8	1	5200.00
561	143	45	2	5200.00
562	144	29	3	450.00
563	144	30	2	500.00
564	144	37	5	4200.00
565	144	24	1	950.00
566	145	1	4	650.00
567	145	30	1	500.00
568	146	48	4	2000.00
569	146	37	4	4200.00
570	146	17	4	280.00
571	146	7	2	600.00
572	147	21	5	220.00
573	147	1	3	650.00
574	147	23	2	800.00
575	147	6	1	1600.00
576	147	42	2	9500.00
577	147	19	1	250.00
578	148	50	2	950.00
579	148	26	3	850.00
580	149	12	2	5500.00
581	149	41	1	3600.00
582	149	34	3	3900.00
583	149	44	5	2900.00
584	150	25	3	1100.00
585	150	12	2	5500.00
586	150	42	3	9500.00
587	150	23	2	800.00
588	151	24	5	950.00
589	151	17	4	280.00
590	151	16	1	200.00
591	151	4	2	1300.00
592	151	3	4	900.00
593	151	7	4	600.00
594	152	47	1	4200.00
595	152	11	2	2800.00
596	152	20	2	200.00
597	152	39	2	650.00
598	152	38	2	850.00
599	153	41	4	3600.00
600	153	26	2	850.00
601	153	6	2	1600.00
602	153	3	3	900.00
603	153	29	1	450.00
604	154	40	4	2200.00
605	154	33	2	1900.00
606	155	5	4	4800.00
607	155	43	3	8000.00
608	155	4	1	1300.00
609	155	33	4	1900.00
610	156	43	2	8000.00
611	156	12	4	5500.00
612	157	1	3	650.00
613	157	29	5	450.00
614	157	37	2	4200.00
615	157	44	4	2900.00
616	158	35	5	600.00
617	158	21	4	220.00
618	159	35	5	600.00
619	159	41	1	3600.00
620	159	10	1	1900.00
621	159	26	3	850.00
622	159	39	5	650.00
623	160	37	2	4200.00
624	160	27	3	700.00
625	160	24	3	950.00
626	160	31	5	350.00
627	161	13	4	3800.00
628	161	15	1	300.00
629	162	43	5	8000.00
630	162	38	5	850.00
631	162	24	4	950.00
632	163	34	4	3900.00
633	163	16	3	200.00
634	163	37	1	4200.00
635	163	29	2	450.00
636	164	13	1	3800.00
637	164	36	2	750.00
638	164	48	3	2000.00
639	165	13	3	3800.00
640	165	34	4	3900.00
641	166	36	5	750.00
642	166	30	5	500.00
643	166	15	1	300.00
644	167	38	4	850.00
645	167	37	2	4200.00
646	167	6	5	1600.00
647	167	27	5	700.00
648	167	44	5	2900.00
649	167	5	1	4800.00
650	168	7	2	600.00
651	168	30	5	500.00
652	168	44	4	2900.00
653	168	26	1	850.00
654	168	35	2	600.00
655	168	11	3	2800.00
656	169	4	1	1300.00
657	169	26	5	850.00
658	169	16	2	200.00
659	169	50	4	950.00
660	169	24	3	950.00
661	169	3	1	900.00
662	170	28	2	900.00
663	170	6	5	1600.00
664	170	40	1	2200.00
665	171	11	1	2800.00
666	171	24	3	950.00
667	171	48	1	2000.00
668	171	22	2	900.00
669	172	33	4	1900.00
670	172	48	1	2000.00
671	172	34	5	3900.00
672	172	23	3	800.00
673	173	23	3	800.00
674	173	36	5	750.00
675	174	3	2	900.00
676	174	44	3	2900.00
677	175	13	5	3800.00
678	175	45	4	5200.00
679	175	29	1	450.00
680	175	2	1	700.00
681	176	8	5	5200.00
682	176	5	3	4800.00
683	176	17	4	280.00
684	176	12	2	5500.00
685	176	10	5	1900.00
686	177	35	4	600.00
687	177	45	1	5200.00
688	177	49	1	550.00
689	177	18	3	4500.00
690	178	32	1	750.00
691	178	33	1	1900.00
692	178	31	1	350.00
693	179	40	5	2200.00
694	179	42	4	9500.00
695	179	44	4	2900.00
696	180	45	2	5200.00
697	180	29	5	450.00
698	180	26	5	850.00
699	181	24	5	950.00
700	181	22	2	900.00
701	182	9	2	4900.00
702	182	38	2	850.00
703	182	40	3	2200.00
704	182	3	4	900.00
705	183	37	3	4200.00
706	183	30	1	500.00
707	183	25	3	1100.00
708	183	23	5	800.00
709	184	22	5	900.00
710	184	15	1	300.00
711	184	2	2	700.00
712	184	16	2	200.00
713	184	30	3	500.00
714	185	18	5	4500.00
715	185	5	5	4800.00
716	185	33	5	1900.00
717	185	17	5	280.00
718	185	23	2	800.00
719	186	36	1	750.00
720	186	50	2	950.00
721	187	41	2	3600.00
722	187	37	2	4200.00
723	187	7	1	600.00
724	187	24	3	950.00
725	187	19	3	250.00
726	188	33	5	1900.00
727	188	41	4	3600.00
728	188	16	3	200.00
729	188	23	1	800.00
730	189	43	3	8000.00
731	189	21	2	220.00
732	189	31	2	350.00
733	189	33	3	1900.00
734	190	9	4	4900.00
735	190	14	4	250.00
736	190	1	4	650.00
737	191	37	1	4200.00
738	191	50	2	950.00
739	191	20	3	200.00
740	191	11	3	2800.00
741	191	38	3	850.00
742	192	36	1	750.00
743	192	43	5	8000.00
744	192	22	2	900.00
745	192	5	3	4800.00
746	192	13	5	3800.00
747	192	38	3	850.00
748	193	23	1	800.00
749	193	50	4	950.00
750	193	45	3	5200.00
751	193	28	2	900.00
752	193	47	3	4200.00
753	194	35	3	600.00
754	194	2	2	700.00
755	194	49	1	550.00
756	194	11	2	2800.00
757	195	26	2	850.00
758	195	29	5	450.00
759	196	33	2	1900.00
760	196	42	1	9500.00
761	196	7	2	600.00
762	196	13	5	3800.00
763	197	6	5	1600.00
764	197	5	3	4800.00
765	198	1	5	650.00
766	198	13	1	3800.00
767	198	18	3	4500.00
768	199	14	3	250.00
769	199	21	1	220.00
770	200	26	1	850.00
771	200	40	4	2200.00
772	200	44	1	2900.00
773	200	22	1	900.00
774	200	12	5	5500.00
775	201	49	1	550.00
776	201	50	1	950.00
777	202	26	1	850.00
778	202	44	1	2900.00
779	203	26	10	850.00
\.


--
-- Data for Name: orders; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.orders (order_id, customer_id, employee_id, order_date, status) FROM stdin;
1	24	8	2025-06-18 11:15:00	оплачен
2	86	6	2025-01-17 13:19:00	доставлен
3	22	3	2025-06-19 15:33:00	доставлен
4	11	5	2025-02-10 12:46:00	оплачен
5	98	4	2025-03-05 17:34:00	оплачен
6	56	3	2025-07-02 13:16:00	доставлен
7	48	8	2025-08-31 11:20:00	оплачен
8	47	6	2025-04-09 13:31:00	доставлен
9	81	6	2025-07-30 12:13:00	доставлен
10	60	3	2025-07-12 08:35:00	доставлен
11	96	3	2025-05-12 11:19:00	отменён
12	35	5	2025-06-23 14:11:00	отменён
13	96	5	2025-01-23 12:28:00	доставлен
14	93	8	2025-06-02 08:03:00	доставлен
15	14	6	2025-01-13 11:59:00	оплачен
16	56	6	2025-07-17 12:17:00	доставлен
17	2	5	2025-09-12 11:07:00	доставлен
18	41	6	2025-05-01 13:35:00	доставлен
19	26	6	2025-02-10 16:44:00	доставлен
20	9	3	2025-05-07 14:57:00	оплачен
21	55	3	2025-06-16 10:44:00	доставлен
22	11	4	2025-05-16 18:39:00	доставлен
23	91	6	2025-08-04 16:30:00	доставлен
24	54	6	2025-04-30 10:16:00	отменён
25	69	3	2025-05-01 20:45:00	доставлен
26	73	5	2025-05-31 12:46:00	доставлен
27	34	4	2025-05-11 20:35:00	оплачен
28	32	4	2025-05-07 11:10:00	доставлен
29	25	5	2025-05-25 17:52:00	доставлен
30	32	8	2025-07-22 12:17:00	новый
31	13	6	2025-04-29 19:05:00	доставлен
32	61	4	2025-02-22 08:04:00	оплачен
33	38	4	2025-07-11 08:41:00	доставлен
34	77	8	2025-01-26 11:14:00	доставлен
35	66	4	2025-02-08 14:21:00	оплачен
36	1	3	2025-05-14 19:20:00	отменён
37	5	5	2025-06-29 11:42:00	доставлен
38	27	5	2025-03-14 08:45:00	доставлен
39	42	6	2025-04-15 08:11:00	доставлен
40	40	3	2025-04-05 18:35:00	доставлен
41	71	6	2025-01-17 16:27:00	доставлен
42	51	8	2025-07-28 09:43:00	доставлен
43	21	6	2025-02-16 19:08:00	доставлен
44	86	5	2025-07-29 12:50:00	оплачен
45	96	8	2025-01-27 13:19:00	доставлен
46	3	5	2025-08-01 15:06:00	доставлен
47	52	4	2025-07-20 20:25:00	доставлен
48	55	3	2025-08-11 10:40:00	доставлен
49	47	6	2025-07-27 17:51:00	доставлен
50	7	8	2025-03-08 08:15:00	доставлен
51	74	8	2025-07-23 09:31:00	доставлен
52	19	5	2025-09-16 10:55:00	доставлен
53	22	3	2025-03-24 16:53:00	доставлен
54	97	4	2025-07-16 16:22:00	доставлен
55	62	5	2025-03-06 08:44:00	доставлен
56	92	8	2025-07-18 09:28:00	доставлен
57	52	8	2025-04-24 18:35:00	доставлен
58	73	4	2025-08-31 11:07:00	доставлен
59	21	6	2025-07-24 16:50:00	доставлен
60	32	4	2025-03-05 10:33:00	доставлен
61	42	3	2025-01-20 19:23:00	оплачен
62	81	5	2025-08-22 17:23:00	оплачен
63	32	6	2025-06-07 17:56:00	оплачен
64	65	6	2025-07-08 15:37:00	доставлен
65	80	6	2025-01-12 08:03:00	оплачен
66	98	8	2025-05-01 15:37:00	оплачен
67	52	3	2025-04-02 16:04:00	доставлен
68	56	5	2025-03-07 14:07:00	доставлен
69	66	3	2025-08-15 16:36:00	доставлен
70	94	5	2025-03-08 09:24:00	новый
71	97	8	2025-02-10 08:55:00	оплачен
72	9	8	2025-03-11 08:26:00	доставлен
73	63	5	2025-04-10 10:14:00	доставлен
74	45	8	2025-04-24 09:07:00	доставлен
75	79	5	2025-03-23 13:31:00	оплачен
76	65	6	2025-03-15 12:20:00	доставлен
77	65	4	2025-05-15 18:30:00	доставлен
78	26	4	2025-07-10 08:37:00	оплачен
79	36	5	2025-03-24 18:51:00	оплачен
80	15	8	2025-03-28 12:30:00	доставлен
81	72	8	2025-07-04 15:43:00	отменён
82	69	6	2025-02-23 12:18:00	доставлен
83	48	8	2025-05-16 14:24:00	доставлен
84	98	3	2025-07-04 13:38:00	оплачен
85	79	3	2025-04-28 11:00:00	доставлен
86	82	8	2025-05-10 13:17:00	доставлен
87	5	4	2025-01-01 20:45:00	доставлен
88	81	6	2025-05-29 18:30:00	оплачен
89	17	6	2025-07-06 08:48:00	доставлен
90	7	3	2025-01-24 08:22:00	отменён
91	14	8	2025-07-01 13:11:00	доставлен
92	75	5	2025-04-25 15:03:00	отменён
93	47	8	2025-03-10 11:29:00	оплачен
94	2	4	2025-03-23 10:17:00	доставлен
95	9	4	2025-08-19 09:38:00	доставлен
96	2	3	2025-07-25 12:30:00	новый
97	83	8	2025-06-29 18:08:00	оплачен
98	22	3	2025-09-10 12:14:00	доставлен
99	4	6	2025-02-01 17:04:00	доставлен
100	8	3	2025-05-02 10:43:00	доставлен
101	53	4	2025-04-11 10:25:00	новый
102	83	6	2025-09-17 19:03:00	отменён
103	40	3	2025-03-31 16:40:00	доставлен
104	62	8	2025-01-25 20:21:00	доставлен
105	96	6	2025-07-12 15:27:00	доставлен
106	29	3	2025-08-20 10:59:00	доставлен
107	5	3	2025-04-29 18:59:00	доставлен
108	7	5	2025-05-15 20:08:00	новый
109	67	5	2025-08-12 19:42:00	доставлен
110	65	3	2025-04-22 09:27:00	доставлен
111	96	4	2025-05-14 12:01:00	доставлен
112	50	5	2025-06-17 11:16:00	отменён
113	81	8	2025-05-03 14:28:00	оплачен
114	90	3	2025-08-30 17:03:00	доставлен
115	30	8	2025-08-12 20:22:00	доставлен
116	80	8	2025-04-19 14:40:00	доставлен
117	5	3	2025-03-29 10:28:00	доставлен
118	21	5	2025-02-24 18:36:00	доставлен
119	6	4	2025-01-15 08:31:00	доставлен
120	6	3	2025-02-04 20:34:00	отменён
121	69	3	2025-07-06 11:24:00	оплачен
122	27	4	2025-02-24 12:12:00	доставлен
123	97	3	2025-01-18 08:35:00	доставлен
124	17	3	2025-09-02 09:42:00	доставлен
125	44	6	2025-05-31 13:26:00	доставлен
126	33	5	2025-01-11 13:59:00	доставлен
127	99	8	2025-07-08 13:28:00	новый
128	80	3	2025-09-01 12:54:00	оплачен
129	67	3	2025-01-16 15:26:00	доставлен
130	7	8	2025-08-29 20:01:00	отменён
131	12	8	2025-04-21 20:11:00	доставлен
132	1	8	2025-03-29 15:26:00	доставлен
133	97	3	2025-05-28 21:00:00	доставлен
134	13	6	2025-06-28 16:22:00	доставлен
135	45	8	2025-09-11 18:06:00	доставлен
136	28	4	2025-03-23 12:50:00	оплачен
137	82	3	2025-03-26 09:52:00	оплачен
138	42	5	2025-02-23 18:43:00	доставлен
139	96	3	2025-07-25 14:44:00	оплачен
140	27	5	2025-01-13 14:20:00	доставлен
141	65	4	2025-08-08 17:18:00	оплачен
142	17	8	2025-04-30 15:51:00	отменён
143	75	5	2025-01-18 13:56:00	новый
144	85	8	2025-03-21 15:41:00	доставлен
145	57	5	2025-03-28 15:54:00	отменён
146	43	6	2025-04-29 10:09:00	доставлен
147	35	5	2025-09-17 11:16:00	отменён
148	20	4	2025-03-21 20:20:00	доставлен
149	31	5	2025-06-28 10:44:00	доставлен
150	14	4	2025-05-13 20:26:00	доставлен
151	20	4	2025-04-11 14:33:00	доставлен
152	36	4	2025-06-02 15:25:00	доставлен
153	27	6	2025-02-24 12:47:00	оплачен
154	52	6	2025-01-18 08:12:00	доставлен
155	38	6	2025-09-14 18:47:00	доставлен
156	78	6	2025-03-14 12:23:00	доставлен
157	90	8	2025-05-05 15:20:00	отменён
158	86	8	2025-08-04 11:54:00	доставлен
159	16	6	2025-04-03 18:56:00	оплачен
160	81	3	2025-06-10 12:26:00	оплачен
161	92	4	2025-05-05 14:49:00	доставлен
162	59	3	2025-08-05 16:14:00	отменён
163	87	4	2025-07-29 16:50:00	доставлен
164	63	3	2025-01-06 14:38:00	доставлен
165	28	4	2025-05-09 17:16:00	доставлен
166	74	6	2025-06-28 09:43:00	новый
167	61	8	2025-04-15 20:14:00	доставлен
168	44	6	2025-07-09 16:54:00	оплачен
169	24	6	2025-04-18 19:40:00	новый
170	79	5	2025-03-04 20:26:00	доставлен
171	49	6	2025-05-10 12:40:00	доставлен
172	54	6	2025-01-07 09:16:00	доставлен
173	29	5	2025-05-16 09:51:00	оплачен
174	60	4	2025-04-23 14:41:00	доставлен
175	82	4	2025-03-08 09:10:00	оплачен
176	46	6	2025-04-26 10:29:00	оплачен
177	71	4	2025-05-31 20:58:00	оплачен
178	35	6	2025-07-01 11:55:00	доставлен
179	24	6	2025-08-07 19:35:00	доставлен
180	32	5	2025-05-24 14:06:00	доставлен
181	55	8	2025-09-03 16:16:00	доставлен
182	39	6	2025-07-05 10:36:00	доставлен
183	42	4	2025-02-13 17:38:00	новый
184	75	3	2025-06-26 18:48:00	доставлен
185	84	5	2025-04-18 09:13:00	доставлен
186	19	4	2025-02-21 17:52:00	доставлен
187	20	4	2025-08-20 13:54:00	оплачен
188	89	8	2025-03-27 18:24:00	доставлен
189	64	4	2025-06-02 11:22:00	новый
190	57	3	2025-02-10 20:39:00	новый
191	54	4	2025-03-02 12:30:00	доставлен
192	72	3	2025-08-31 16:24:00	оплачен
193	90	6	2025-08-28 10:27:00	доставлен
194	70	8	2025-09-13 10:48:00	доставлен
195	60	8	2025-03-24 13:28:00	оплачен
196	48	6	2025-06-01 15:56:00	оплачен
197	82	5	2025-02-08 11:04:00	доставлен
198	6	5	2025-01-11 18:24:00	доставлен
199	97	4	2025-09-05 16:16:00	доставлен
200	54	4	2025-04-20 20:15:00	доставлен
201	101	\N	2026-09-30 12:28:12.568181	новый
202	101	\N	2026-09-30 12:30:17.027637	новый
203	101	\N	2026-10-07 11:31:53.886669	новый
\.


--
-- Data for Name: payments; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.payments (payment_id, order_id, amount, payment_method, payment_date) FROM stdin;
1	1	27800.00	Kaspi QR	2025-06-18 12:05:00
2	2	21750.00	Kaspi QR	2025-01-17 13:58:00
3	3	22300.00	Kaspi QR	2025-06-19 15:50:00
4	4	26350.00	Kaspi QR	2025-02-10 13:42:00
5	5	8600.00	наличные	2025-03-05 17:36:00
6	6	60900.00	Kaspi QR	2025-07-02 13:53:00
7	7	39200.00	Kaspi QR	2025-08-31 11:24:00
8	8	30000.00	Kaspi QR	2025-04-09 14:11:00
9	9	29800.00	Kaspi QR	2025-07-30 12:24:00
10	10	11580.00	наличные	2025-07-12 08:37:00
11	13	20000.00	карта	2025-01-23 12:42:00
12	14	3400.00	карта	2025-06-02 08:37:00
13	15	8200.00	наличные	2025-01-13 12:22:00
14	16	5950.00	Kaspi QR	2025-07-17 12:45:00
15	17	49950.00	Kaspi QR	2025-09-12 11:42:00
16	18	8750.00	карта	2025-05-01 14:18:00
17	19	19300.00	Kaspi QR	2025-02-10 16:59:00
18	20	46450.00	Kaspi QR	2025-05-07 15:50:00
19	21	40300.00	Kaspi QR	2025-06-16 11:33:00
20	22	33350.00	наличные	2025-05-16 19:29:00
21	23	16800.00	Kaspi QR	2025-08-04 17:12:00
22	25	34750.00	Kaspi QR	2025-05-01 21:21:00
23	26	5400.00	Kaspi QR	2025-05-31 13:10:00
24	27	22950.00	Kaspi QR	2025-05-11 20:44:00
25	28	12950.00	Kaspi QR	2025-05-07 11:11:00
26	29	54450.00	Kaspi QR	2025-05-25 17:59:00
27	31	20350.00	Kaspi QR	2025-04-29 19:15:00
28	32	9720.00	карта	2025-02-22 08:30:00
29	33	13200.00	наличные	2025-07-11 09:41:00
30	34	25470.00	наличные	2025-01-26 11:54:00
31	35	52980.00	карта	2025-02-08 14:29:00
32	37	41420.00	наличные	2025-06-29 12:17:00
33	38	20050.00	карта	2025-03-14 09:21:00
34	39	24580.00	карта	2025-04-15 08:28:00
35	40	25300.00	Kaspi QR	2025-04-05 19:23:00
36	41	1710.00	карта	2025-01-17 17:25:00
37	42	35700.00	карта	2025-07-28 10:39:00
38	43	15800.00	карта	2025-02-16 19:42:00
39	44	4850.00	наличные	2025-07-29 13:13:00
40	45	9940.00	карта	2025-01-27 13:48:00
41	46	7900.00	Kaspi QR	2025-08-01 15:20:00
42	47	10900.00	Kaspi QR	2025-07-20 21:23:00
43	48	6240.00	Kaspi QR	2025-08-11 11:10:00
44	49	5700.00	карта	2025-07-27 18:12:00
45	50	20710.00	наличные	2025-03-08 08:22:00
46	51	25800.00	наличные	2025-07-23 09:36:00
47	52	39250.00	Kaspi QR	2025-09-16 11:39:00
48	53	44900.00	Kaspi QR	2025-03-24 16:57:00
49	54	20800.00	карта	2025-07-16 16:59:00
50	55	66900.00	Kaspi QR	2025-03-06 09:11:00
51	56	42800.00	Kaspi QR	2025-07-18 10:11:00
52	57	14100.00	карта	2025-04-24 18:37:00
53	58	9400.00	Kaspi QR	2025-08-31 11:09:00
54	59	26550.00	Kaspi QR	2025-07-24 17:36:00
55	60	48750.00	Kaspi QR	2025-03-05 10:49:00
56	61	9300.00	карта	2025-01-20 19:46:00
57	62	10890.00	карта	2025-08-22 17:44:00
58	63	29600.00	Kaspi QR	2025-06-07 18:38:00
59	64	29100.00	Kaspi QR	2025-07-08 15:57:00
60	65	28750.00	Kaspi QR	2025-01-12 08:17:00
61	66	41100.00	карта	2025-05-01 16:08:00
62	67	26300.00	Kaspi QR	2025-04-02 16:53:00
63	68	19200.00	карта	2025-03-07 15:00:00
64	69	19980.00	Kaspi QR	2025-08-15 16:55:00
65	71	21150.00	наличные	2025-02-10 09:17:00
66	72	39500.00	наличные	2025-03-11 08:58:00
67	73	17300.00	карта	2025-04-10 10:25:00
68	74	1500.00	Kaspi QR	2025-04-24 09:51:00
69	75	1200.00	Kaspi QR	2025-03-23 13:45:00
70	76	3850.00	наличные	2025-03-15 13:17:00
71	77	38950.00	карта	2025-05-15 19:25:00
72	78	39100.00	Kaspi QR	2025-07-10 08:40:00
73	79	77800.00	Kaspi QR	2025-03-24 19:03:00
74	80	8100.00	Kaspi QR	2025-03-28 13:26:00
75	82	19350.00	карта	2025-02-23 13:18:00
76	83	47900.00	Kaspi QR	2025-05-16 15:08:00
77	84	75000.00	наличные	2025-07-04 14:30:00
78	85	9650.00	наличные	2025-04-28 11:10:00
79	86	9050.00	наличные	2025-05-10 13:26:00
80	87	5450.00	Kaspi QR	2025-01-01 20:55:00
81	88	47650.00	Kaspi QR	2025-05-29 18:37:00
82	89	18450.00	карта	2025-07-06 09:18:00
83	91	4940.00	Kaspi QR	2025-07-01 13:17:00
84	93	16950.00	Kaspi QR	2025-03-10 11:51:00
85	94	20750.00	Kaspi QR	2025-03-23 11:14:00
86	95	10550.00	Kaspi QR	2025-08-19 10:36:00
87	97	8400.00	наличные	2025-06-29 18:46:00
88	98	35200.00	карта	2025-09-10 12:27:00
89	99	63100.00	наличные	2025-02-01 17:07:00
90	100	3450.00	карта	2025-05-02 11:16:00
91	103	6350.00	карта	2025-03-31 17:17:00
92	104	26800.00	Kaspi QR	2025-01-25 21:06:00
93	105	36650.00	наличные	2025-07-12 16:14:00
94	106	22500.00	наличные	2025-08-20 11:03:00
95	107	22200.00	Kaspi QR	2025-04-29 19:04:00
96	109	11700.00	наличные	2025-08-12 19:50:00
97	110	3000.00	Kaspi QR	2025-04-22 09:36:00
98	111	39000.00	Kaspi QR	2025-05-14 12:02:00
99	113	34100.00	карта	2025-05-03 14:43:00
100	114	7850.00	карта	2025-08-30 17:44:00
101	115	12750.00	наличные	2025-08-12 20:56:00
102	116	19500.00	Kaspi QR	2025-04-19 15:34:00
103	117	34650.00	Kaspi QR	2025-03-29 11:27:00
104	118	8700.00	наличные	2025-02-24 18:59:00
105	119	12550.00	карта	2025-01-15 09:26:00
106	121	44600.00	карта	2025-07-06 12:11:00
107	122	13600.00	наличные	2025-02-24 12:30:00
108	123	18150.00	карта	2025-01-18 08:36:00
109	124	20700.00	Kaspi QR	2025-09-02 10:00:00
110	125	7950.00	наличные	2025-05-31 13:29:00
111	126	43100.00	карта	2025-01-11 14:32:00
112	128	26250.00	наличные	2025-09-01 13:21:00
113	129	13300.00	Kaspi QR	2025-01-16 15:44:00
114	131	2150.00	наличные	2025-04-21 20:32:00
115	132	2460.00	наличные	2025-03-29 16:08:00
116	133	28800.00	Kaspi QR	2025-05-28 21:35:00
117	134	35500.00	Kaspi QR	2025-06-28 16:58:00
118	135	39500.00	Kaspi QR	2025-09-11 18:51:00
119	136	28650.00	Kaspi QR	2025-03-23 13:46:00
120	137	15520.00	Kaspi QR	2025-03-26 10:18:00
121	138	27600.00	Kaspi QR	2025-02-23 19:04:00
122	139	13600.00	Kaspi QR	2025-07-25 15:09:00
123	140	40500.00	карта	2025-01-13 14:45:00
124	141	24950.00	Kaspi QR	2025-08-08 18:15:00
125	144	24300.00	Kaspi QR	2025-03-21 16:33:00
126	146	27120.00	карта	2025-04-29 11:07:00
127	148	4450.00	наличные	2025-03-21 20:36:00
128	149	40800.00	Kaspi QR	2025-06-28 11:29:00
129	150	44400.00	Kaspi QR	2025-05-13 20:42:00
130	151	14670.00	карта	2025-04-11 15:16:00
131	152	13200.00	наличные	2025-06-02 15:31:00
132	153	22450.00	наличные	2025-02-24 13:46:00
133	154	12600.00	наличные	2025-01-18 08:38:00
134	155	52100.00	Kaspi QR	2025-09-14 19:31:00
135	156	38000.00	Kaspi QR	2025-03-14 12:59:00
136	158	3880.00	Kaspi QR	2025-08-04 12:24:00
137	159	14300.00	наличные	2025-04-03 19:27:00
138	160	15100.00	Kaspi QR	2025-06-10 12:59:00
139	161	15500.00	Kaspi QR	2025-05-05 15:27:00
140	163	21300.00	Kaspi QR	2025-07-29 17:06:00
141	164	11300.00	Kaspi QR	2025-01-06 15:01:00
142	165	27000.00	наличные	2025-05-09 17:42:00
143	167	42600.00	Kaspi QR	2025-04-15 20:54:00
144	168	25750.00	Kaspi QR	2025-07-09 16:59:00
145	170	12000.00	карта	2025-03-04 21:26:00
146	171	9450.00	Kaspi QR	2025-05-10 12:57:00
147	172	31500.00	Kaspi QR	2025-01-07 10:11:00
148	173	6150.00	Kaspi QR	2025-05-16 10:25:00
149	174	10500.00	Kaspi QR	2025-04-23 15:18:00
150	175	40950.00	карта	2025-03-08 09:20:00
151	176	62020.00	наличные	2025-04-26 11:29:00
152	177	21650.00	Kaspi QR	2025-05-31 21:32:00
153	178	3000.00	карта	2025-07-01 12:29:00
154	179	60600.00	карта	2025-08-07 20:28:00
155	180	16900.00	Kaspi QR	2025-05-24 14:22:00
156	181	6550.00	карта	2025-09-03 16:26:00
157	182	21700.00	Kaspi QR	2025-07-05 10:48:00
158	184	8100.00	наличные	2025-06-26 19:09:00
159	185	59000.00	Kaspi QR	2025-04-18 09:37:00
160	186	2650.00	Kaspi QR	2025-02-21 18:00:00
161	187	19800.00	Kaspi QR	2025-08-20 14:04:00
162	188	25300.00	Kaspi QR	2025-03-27 18:49:00
163	191	17650.00	наличные	2025-03-02 12:54:00
164	192	78500.00	Kaspi QR	2025-08-31 17:07:00
165	193	34600.00	Kaspi QR	2025-08-28 10:56:00
166	194	9350.00	наличные	2025-09-13 11:06:00
167	195	3950.00	Kaspi QR	2025-03-24 13:47:00
168	196	33500.00	Kaspi QR	2025-06-01 16:41:00
169	197	22400.00	наличные	2025-02-08 11:33:00
170	198	20550.00	Kaspi QR	2025-01-11 19:11:00
171	199	970.00	карта	2025-09-05 17:05:00
172	200	40950.00	карта	2025-04-20 20:16:00
\.


--
-- Data for Name: products; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.products (product_id, product_name, category_id, supplier_id, unit, price, stock_quantity, production_date, expiry_date, image_url) FROM stdin;
5	Сыр Российский	1	1	кг	4800.00	56	2025-09-04	2025-12-03	\N
31	Вода минеральная 1,5 л	6	8	шт	350.00	125	2025-09-03	2026-09-03	\N
1	Молоко 3,2% 1 л	1	1	шт	650.00	175	2025-09-21	2025-10-01	/uploads/products/1.jpg
2	Кефир 2,5% 1 л	1	1	шт	700.00	148	2025-09-05	2025-09-15	/uploads/products/2.jpg
3	Сметана 20% 400 г	1	1	шт	900.00	243	2025-09-17	2025-10-07	/uploads/products/3.jpg
4	Творог 5% 500 г	1	1	шт	1300.00	77	2025-09-23	2025-10-07	/uploads/products/4.jpg
6	Масло сливочное 82% 200 г	1	1	шт	1600.00	288	2025-09-10	2025-11-09	/uploads/products/6.jpg
7	Айран 1 л	1	1	шт	600.00	118	2025-09-19	2025-10-03	/uploads/products/7.jpg
8	Говядина вырезка	2	2	кг	5200.00	153	2025-09-13	2025-09-18	/uploads/products/8.jpg
9	Баранина	2	2	кг	4900.00	20	2025-09-08	2025-09-13	/uploads/products/9.jpg
10	Курица целая	2	5	кг	1900.00	295	2025-09-01	2025-09-08	/uploads/products/10.jpg
11	Куриное филе	2	5	кг	2800.00	255	2025-09-10	2025-09-17	/uploads/products/11.jpg
12	Конина	2	2	кг	5500.00	181	2025-09-09	2025-09-14	/uploads/products/12.jpg
13	Фарш говяжий	2	2	кг	3800.00	144	2025-09-21	2025-09-24	/uploads/products/13.jpg
14	Хлеб белый	3	9	шт	250.00	289	2025-09-16	2025-09-20	/uploads/products/14.jpg
15	Хлеб ржаной	3	9	шт	300.00	300	2025-09-08	2025-09-13	/uploads/products/15.jpg
16	Лепёшка тандырная	3	9	шт	200.00	34	2025-09-08	2025-09-11	/uploads/products/16.jpg
17	Батон нарезной	3	9	шт	280.00	177	2025-09-14	2025-09-18	/uploads/products/17.jpg
18	Торт Наполеон	3	9	шт	4500.00	31	2025-09-02	2025-09-07	/uploads/products/18.jpg
19	Картофель	4	2	кг	250.00	275	2025-09-07	2025-11-06	/uploads/products/19.jpg
20	Лук репчатый	4	2	кг	200.00	235	2025-09-22	2025-11-21	/uploads/products/20.jpg
21	Морковь	4	2	кг	220.00	151	2025-09-03	2025-10-18	/uploads/products/21.jpg
22	Помидоры	4	2	кг	900.00	237	2025-09-08	2025-09-18	/uploads/products/22.jpg
23	Огурцы	4	2	кг	800.00	136	2025-09-12	2025-09-22	/uploads/products/23.jpg
24	Яблоки Апорт	4	2	кг	950.00	37	2025-09-16	2025-12-15	/uploads/products/24.jpg
25	Бананы	4	2	кг	1100.00	193	2025-09-23	2025-10-03	/uploads/products/25.jpg
27	Гречка 900 г	5	3	шт	700.00	222	2025-09-12	2026-09-12	/uploads/products/27.jpg
28	Мука пшеничная 2 кг	5	3	шт	900.00	23	2025-09-07	2026-09-07	/uploads/products/28.jpg
29	Макароны спагетти 400 г	5	3	шт	450.00	169	2025-09-26	2027-09-26	/uploads/products/29.jpg
30	Овсяные хлопья 500 г	5	3	шт	500.00	278	2025-09-24	2026-09-24	/uploads/products/30.jpg
32	Сок яблочный 1 л	6	7	шт	750.00	122	2025-09-16	2026-09-16	/uploads/products/32.jpg
33	Чай чёрный 100 пакетиков	6	7	шт	1900.00	119	2025-09-10	2027-09-10	/uploads/products/33.jpg
34	Кофе растворимый 190 г	6	7	шт	3900.00	258	2025-09-08	2027-09-08	/uploads/products/34.jpg
35	Кока-кола 1 л	6	7	шт	600.00	155	2025-09-08	2026-06-05	/uploads/products/35.jpg
36	Шоколад Казахстанский 100 г	7	4	шт	750.00	171	2025-09-25	2026-09-25	/uploads/products/36.jpg
37	Конфеты Каракум	7	4	кг	4200.00	273	2025-09-04	2026-03-03	/uploads/products/37.jpg
38	Печенье овсяное 400 г	7	4	шт	850.00	115	2025-09-20	2026-01-18	/uploads/products/38.jpg
39	Вафли 300 г	7	4	шт	650.00	268	2025-09-08	2026-03-07	/uploads/products/39.jpg
40	Халва подсолнечная	7	4	кг	2200.00	48	2025-09-14	2026-01-12	/uploads/products/40.jpg
41	Колбаса докторская	8	6	кг	3600.00	94	2025-09-20	2025-10-10	/uploads/products/41.jpg
42	Казы	8	6	кг	9500.00	47	2025-09-13	2025-10-13	/uploads/products/42.jpg
43	Шужук	8	6	кг	8000.00	32	2025-09-07	2025-10-07	/uploads/products/43.jpg
45	Колбаса сервелат	8	6	кг	5200.00	46	2025-09-14	2025-10-29	/uploads/products/45.jpg
46	Сазан свежемороженый	9	10	кг	2300.00	50	2025-09-23	2026-03-22	/uploads/products/46.jpg
47	Судак филе	9	10	кг	4200.00	221	2025-09-06	2026-03-05	/uploads/products/47.jpg
48	Сельдь солёная	9	10	кг	2000.00	180	2025-09-15	2025-11-14	/uploads/products/48.jpg
44	Сосиски молочные	8	6	кг	2900.00	91	2025-09-20	2025-10-10	/uploads/products/44.jpg
26	Рис Кубань 1 кг	5	3	шт	850.00	224	2025-09-23	2026-09-23	/uploads/products/26.jpg
49	Сахар 1 кг	10	3	шт	550.00	76	2025-09-24	2027-09-24	/uploads/products/49.jpg
50	Масло подсолнечное 1 л	10	7	шт	950.00	103	2025-09-03	2026-09-03	/uploads/products/50.jpg
\.


--
-- Data for Name: suppliers; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.suppliers (supplier_id, supplier_name, city, phone, email) FROM stdin;
1	ТОО Food Master	Алматы	+7 727 307 13 25	info1@supplier.kz
2	ТОО Раимбек Агро	Алматы	+7 727 314 16 30	info2@supplier.kz
3	ТОО Цесна-Астык	Астана	+7 727 321 19 35	info3@supplier.kz
4	ТОО Рахат	Алматы	+7 727 328 22 40	info4@supplier.kz
5	ТОО Баян Сулу	Костанай	+7 727 335 25 45	info5@supplier.kz
6	ТОО Первомайские деликатесы	Алматы	+7 727 342 28 50	info6@supplier.kz
7	ТОО Шин-Лайн	Алматы	+7 727 349 31 55	info7@supplier.kz
8	ТОО Капал Арасан	Алматы	+7 727 356 34 60	info8@supplier.kz
9	ТОО Аксай нан	Алматы	+7 727 363 37 65	info9@supplier.kz
10	ТОО Балык Каспий	Атырау	+7 727 370 40 70	info10@supplier.kz
\.


--
-- Name: app_users_user_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.app_users_user_id_seq', 6, true);


--
-- Name: appointments_appointment_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.appointments_appointment_id_seq', 5, true);


--
-- Name: categories_category_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.categories_category_id_seq', 10, true);


--
-- Name: customers_customer_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.customers_customer_id_seq', 101, true);


--
-- Name: doctors_doctor_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.doctors_doctor_id_seq', 4, true);


--
-- Name: employees_employee_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.employees_employee_id_seq', 10, true);


--
-- Name: order_items_order_item_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.order_items_order_item_id_seq', 779, true);


--
-- Name: orders_order_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.orders_order_id_seq', 203, true);


--
-- Name: patients_patient_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.patients_patient_id_seq', 4, true);


--
-- Name: payments_payment_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.payments_payment_id_seq', 172, true);


--
-- Name: products_product_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.products_product_id_seq', 50, true);


--
-- Name: suppliers_supplier_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.suppliers_supplier_id_seq', 10, true);


--
-- Name: app_users app_users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.app_users
    ADD CONSTRAINT app_users_pkey PRIMARY KEY (user_id);


--
-- Name: app_users app_users_username_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.app_users
    ADD CONSTRAINT app_users_username_key UNIQUE (username);


--
-- Name: categories categories_category_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.categories
    ADD CONSTRAINT categories_category_name_key UNIQUE (category_name);


--
-- Name: categories categories_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.categories
    ADD CONSTRAINT categories_pkey PRIMARY KEY (category_id);


--
-- Name: customers customers_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customers
    ADD CONSTRAINT customers_email_key UNIQUE (email);


--
-- Name: customers customers_phone_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customers
    ADD CONSTRAINT customers_phone_key UNIQUE (phone);


--
-- Name: customers customers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customers
    ADD CONSTRAINT customers_pkey PRIMARY KEY (customer_id);


--
-- Name: employees employees_phone_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employees
    ADD CONSTRAINT employees_phone_key UNIQUE (phone);


--
-- Name: employees employees_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employees
    ADD CONSTRAINT employees_pkey PRIMARY KEY (employee_id);


--
-- Name: order_items order_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_pkey PRIMARY KEY (order_item_id);


--
-- Name: orders orders_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_pkey PRIMARY KEY (order_id);


--
-- Name: payments payments_order_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_order_id_key UNIQUE (order_id);


--
-- Name: payments payments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_pkey PRIMARY KEY (payment_id);


--
-- Name: products products_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_pkey PRIMARY KEY (product_id);


--
-- Name: suppliers suppliers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.suppliers
    ADD CONSTRAINT suppliers_pkey PRIMARY KEY (supplier_id);


--
-- Name: order_items order_items_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.orders(order_id) ON DELETE CASCADE;


--
-- Name: order_items order_items_product_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(product_id);


--
-- Name: orders orders_customer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customers(customer_id);


--
-- Name: orders orders_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(employee_id);


--
-- Name: payments payments_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.orders(order_id) ON DELETE CASCADE;


--
-- Name: products products_category_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.categories(category_id);


--
-- Name: products products_supplier_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES public.suppliers(supplier_id);


--
-- PostgreSQL database dump complete
--

\unrestrict jdxHPKhYSSImTmsbO4ExpKtU2NBTyfR2G5mrjrLe7jz7EjNiT5sSqMqXdVjQyNT

