--
-- PostgreSQL database dump
--

\restrict BTWodkrU7KTZlv3jlLAyDZvSjkVoJzEabtxV0grDpHdS06FczqgZ9u9ofgNw8O7

-- Dumped from database version 19.0
-- Dumped by pg_dump version 19.0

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

--
-- Name: estado_asistencia; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.estado_asistencia AS ENUM (
    'presente',
    'tardanza',
    'ausente'
);


--
-- Name: estado_comunicacion; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.estado_comunicacion AS ENUM (
    'borrador',
    'publicado',
    'vencido',
    'archivado'
);


--
-- Name: estado_expediente; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.estado_expediente AS ENUM (
    'activo',
    'retirado',
    'egresado'
);


--
-- Name: estado_matricula; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.estado_matricula AS ENUM (
    'pendiente',
    'activa',
    'finalizada',
    'anulada'
);


--
-- Name: estado_pago; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.estado_pago AS ENUM (
    'pendiente',
    'pagado',
    'vencido'
);


--
-- Name: estado_solicitud; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.estado_solicitud AS ENUM (
    'recibida',
    'observada',
    'evaluacion',
    'rechazada',
    'en_espera',
    'aprobada',
    'matriculado'
);


--
-- Name: estado_usuario; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.estado_usuario AS ENUM (
    'activo',
    'inactivo'
);


--
-- Name: genero_nino; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.genero_nino AS ENUM (
    'M',
    'F'
);


--
-- Name: rol_chat; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.rol_chat AS ENUM (
    'user',
    'assistant',
    'system'
);


--
-- Name: fn_actualizar_timestamp(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_actualizar_timestamp() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    NEW.fecha_ultima_interaccion = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: actividades_educativas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.actividades_educativas (
    id_actividad integer NOT NULL,
    id_grupo integer NOT NULL,
    id_docente integer NOT NULL,
    titulo character varying(150) NOT NULL,
    descripcion text NOT NULL,
    fecha_ejecucion date NOT NULL,
    evidencias_url text,
    observaciones_generales text
);


--
-- Name: actividades_educativas_id_actividad_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.actividades_educativas ALTER COLUMN id_actividad ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.actividades_educativas_id_actividad_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: apoderados; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.apoderados (
    id_apoderado integer NOT NULL,
    nombres character varying(100) NOT NULL,
    apellidos character varying(100) NOT NULL,
    tipo_documento character varying(20) NOT NULL,
    numero_documento character varying(20) NOT NULL,
    telefono character varying(20) NOT NULL,
    email character varying(100),
    direccion text
);


--
-- Name: apoderados_id_apoderado_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.apoderados ALTER COLUMN id_apoderado ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.apoderados_id_apoderado_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: asistencias; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.asistencias (
    id_asistencia integer NOT NULL,
    id_nino integer NOT NULL,
    id_grupo integer NOT NULL,
    fecha date NOT NULL,
    estado_asistencia public.estado_asistencia NOT NULL,
    hora_registro timestamp without time zone NOT NULL,
    id_usuario_registra integer NOT NULL,
    observacion character varying(255)
);


--
-- Name: asistencias_id_asistencia_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.asistencias ALTER COLUMN id_asistencia ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.asistencias_id_asistencia_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: auditoria_operaciones; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.auditoria_operaciones (
    id_auditoria integer NOT NULL,
    id_usuario integer NOT NULL,
    operacion character varying(50) NOT NULL,
    modulo_afectado character varying(50) NOT NULL,
    id_registro_afectado integer NOT NULL,
    detalles text,
    fecha_hora timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: auditoria_operaciones_id_auditoria_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.auditoria_operaciones ALTER COLUMN id_auditoria ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.auditoria_operaciones_id_auditoria_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: chat_messages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.chat_messages (
    id_mensaje integer NOT NULL,
    id_sesion integer NOT NULL,
    rol public.rol_chat NOT NULL,
    contenido text NOT NULL,
    fecha_envio timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: chat_messages_id_mensaje_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.chat_messages ALTER COLUMN id_mensaje ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.chat_messages_id_mensaje_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: chat_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.chat_sessions (
    id_sesion integer NOT NULL,
    id_usuario integer NOT NULL,
    titulo character varying(150),
    fecha_creacion timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    fecha_ultima_interaccion timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: chat_sessions_id_sesion_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.chat_sessions ALTER COLUMN id_sesion ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.chat_sessions_id_sesion_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: comunicaciones; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.comunicaciones (
    id_comunicacion integer NOT NULL,
    id_usuario_crea integer NOT NULL,
    titulo character varying(150) NOT NULL,
    contenido text NOT NULL,
    fecha_publicacion timestamp without time zone NOT NULL,
    fecha_expiracion timestamp without time zone NOT NULL,
    estado public.estado_comunicacion DEFAULT 'borrador'::public.estado_comunicacion
);


--
-- Name: comunicaciones_id_comunicacion_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.comunicaciones ALTER COLUMN id_comunicacion ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.comunicaciones_id_comunicacion_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: evaluaciones_ingreso; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.evaluaciones_ingreso (
    id_evaluacion integer NOT NULL,
    id_solicitud integer NOT NULL,
    id_evaluador integer NOT NULL,
    fecha_evaluacion timestamp without time zone NOT NULL,
    puntaje_total numeric(5,2),
    resultado_cualitativo character varying(100),
    observaciones text
);


--
-- Name: evaluaciones_ingreso_id_evaluacion_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.evaluaciones_ingreso ALTER COLUMN id_evaluacion ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.evaluaciones_ingreso_id_evaluacion_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: grupos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.grupos (
    id_grupo integer NOT NULL,
    nombre_grupo character varying(50) NOT NULL,
    capacidad_maxima integer NOT NULL,
    anio_academico smallint NOT NULL,
    CONSTRAINT grupos_anio_academico_check CHECK (((anio_academico >= 1900) AND (anio_academico <= 9999)))
);


--
-- Name: grupos_id_grupo_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.grupos ALTER COLUMN id_grupo ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.grupos_id_grupo_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: matriculas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.matriculas (
    id_matricula integer NOT NULL,
    id_nino integer NOT NULL,
    id_grupo integer NOT NULL,
    id_solicitud integer,
    anio_academico smallint NOT NULL,
    estado_matricula public.estado_matricula DEFAULT 'pendiente'::public.estado_matricula,
    fecha_matricula timestamp without time zone NOT NULL,
    CONSTRAINT matriculas_anio_academico_check CHECK (((anio_academico >= 1900) AND (anio_academico <= 9999)))
);


--
-- Name: matriculas_id_matricula_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.matriculas ALTER COLUMN id_matricula ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.matriculas_id_matricula_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: mensualidades; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.mensualidades (
    id_mensualidad integer NOT NULL,
    id_matricula integer NOT NULL,
    concepto character varying(100) NOT NULL,
    monto numeric(10,2) NOT NULL,
    fecha_emision date NOT NULL,
    fecha_vencimiento date NOT NULL,
    estado_pago public.estado_pago DEFAULT 'pendiente'::public.estado_pago
);


--
-- Name: mensualidades_id_mensualidad_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.mensualidades ALTER COLUMN id_mensualidad ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.mensualidades_id_mensualidad_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: nino_apoderado; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.nino_apoderado (
    id_nino integer NOT NULL,
    id_apoderado integer NOT NULL,
    parentesco character varying(50) NOT NULL,
    es_principal boolean DEFAULT false
);


--
-- Name: ninos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ninos (
    id_nino integer NOT NULL,
    nombres character varying(100) NOT NULL,
    apellidos character varying(100) NOT NULL,
    fecha_nacimiento date NOT NULL,
    genero public.genero_nino NOT NULL,
    observaciones_medicas text,
    estado_expediente public.estado_expediente DEFAULT 'activo'::public.estado_expediente,
    fecha_registro timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: ninos_id_nino_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.ninos ALTER COLUMN id_nino ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.ninos_id_nino_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: pagos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pagos (
    id_pago integer NOT NULL,
    id_mensualidad integer NOT NULL,
    monto_pagado numeric(10,2) NOT NULL,
    fecha_pagado timestamp without time zone NOT NULL,
    metodo_pago character varying(50) NOT NULL,
    referencia_operacion character varying(100),
    id_usuario_registra integer NOT NULL
);


--
-- Name: pagos_id_pago_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.pagos ALTER COLUMN id_pago ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.pagos_id_pago_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: roles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.roles (
    id_rol integer NOT NULL,
    nombre_rol character varying(50) NOT NULL,
    descripcion text
);


--
-- Name: roles_id_rol_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.roles ALTER COLUMN id_rol ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.roles_id_rol_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: solicitudes_matricula; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.solicitudes_matricula (
    id_solicitud integer NOT NULL,
    codigo_solicitud character varying(30) NOT NULL,
    nombres_nino character varying(100) NOT NULL,
    apellidos_nino character varying(100) NOT NULL,
    fecha_nacimiento_nino date NOT NULL,
    nombres_apoderado character varying(100) NOT NULL,
    apellidos_apoderado character varying(100) NOT NULL,
    telefono_contacto character varying(20) NOT NULL,
    email_contacto character varying(100) NOT NULL,
    estado_solicitud public.estado_solicitud DEFAULT 'recibida'::public.estado_solicitud,
    fecha_solicitud timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    id_evaluador integer,
    fecha_revision timestamp without time zone,
    observaciones_revision text
);


--
-- Name: solicitudes_matricula_id_solicitud_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.solicitudes_matricula ALTER COLUMN id_solicitud ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.solicitudes_matricula_id_solicitud_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: usuarios; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.usuarios (
    id_usuario integer NOT NULL,
    id_rol integer NOT NULL,
    id_apoderado integer,
    nombres character varying(100) NOT NULL,
    apellidos character varying(100) NOT NULL,
    email character varying(100) NOT NULL,
    password_hash character varying(255) NOT NULL,
    estado public.estado_usuario DEFAULT 'activo'::public.estado_usuario,
    fecha_creacion timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: usuarios_id_usuario_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.usuarios ALTER COLUMN id_usuario ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.usuarios_id_usuario_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Data for Name: actividades_educativas; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.actividades_educativas (id_actividad, id_grupo, id_docente, titulo, descripcion, fecha_ejecucion, evidencias_url, observaciones_generales) FROM stdin;
\.


--
-- Data for Name: apoderados; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.apoderados (id_apoderado, nombres, apellidos, tipo_documento, numero_documento, telefono, email, direccion) FROM stdin;
1	Angela Salas	Gonzales	DNI	29152822	987654321	\N	\N
2	Dante Murillo	Murillo	DNI	29384712	988712312	\N	\N
\.


--
-- Data for Name: asistencias; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.asistencias (id_asistencia, id_nino, id_grupo, fecha, estado_asistencia, hora_registro, id_usuario_registra, observacion) FROM stdin;
9	5	1	2026-11-29	presente	2026-11-29 19:26:59.875605	2	Presenta constancia médica.
11	1	1	2026-11-29	presente	2026-11-29 19:26:59.875605	2	\N
8	2	1	2026-11-29	presente	2026-11-29 19:37:11.898728	2	Demora por el tráfico debido a protestas.
7	3	1	2026-11-29	presente	2026-11-29 19:38:27.702999	2	\N
6	6	2	2026-11-29	presente	2026-11-29 19:51:16.072837	2	\N
10	4	1	2026-11-29	tardanza	2026-11-29 19:57:45.718418	3	\N
22	3	1	2026-11-30	presente	2026-11-30 00:02:01.358811	2	\N
23	2	1	2026-11-30	presente	2026-11-30 00:02:01.358811	2	\N
24	5	1	2026-11-30	presente	2026-11-30 00:02:01.358811	2	\N
25	4	1	2026-11-30	presente	2026-11-30 00:02:01.358811	2	\N
26	1	1	2026-11-30	presente	2026-11-30 00:02:01.358811	2	\N
27	6	2	2026-11-30	presente	2026-11-30 00:02:06.100264	2	\N
28	7	2	2026-11-30	presente	2026-11-30 00:02:06.100264	2	\N
\.


--
-- Data for Name: auditoria_operaciones; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.auditoria_operaciones (id_auditoria, id_usuario, operacion, modulo_afectado, id_registro_afectado, detalles, fecha_hora) FROM stdin;
\.


--
-- Data for Name: chat_messages; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.chat_messages (id_mensaje, id_sesion, rol, contenido, fecha_envio) FROM stdin;
\.


--
-- Data for Name: chat_sessions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.chat_sessions (id_sesion, id_usuario, titulo, fecha_creacion, fecha_ultima_interaccion) FROM stdin;
\.


--
-- Data for Name: comunicaciones; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.comunicaciones (id_comunicacion, id_usuario_crea, titulo, contenido, fecha_publicacion, fecha_expiracion, estado) FROM stdin;
\.


--
-- Data for Name: evaluaciones_ingreso; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.evaluaciones_ingreso (id_evaluacion, id_solicitud, id_evaluador, fecha_evaluacion, puntaje_total, resultado_cualitativo, observaciones) FROM stdin;
\.


--
-- Data for Name: grupos; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.grupos (id_grupo, nombre_grupo, capacidad_maxima, anio_academico) FROM stdin;
1	Estrellas	20	2026
2	Girasoles	20	2026
3	Estrellas	20	2027
\.


--
-- Data for Name: matriculas; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.matriculas (id_matricula, id_nino, id_grupo, id_solicitud, anio_academico, estado_matricula, fecha_matricula) FROM stdin;
1	1	1	\N	2026	activa	2026-11-28 15:41:10.815914
2	2	1	\N	2026	activa	2026-11-28 15:41:10.815914
3	3	1	\N	2026	activa	2026-11-28 15:41:10.815914
4	4	1	\N	2026	activa	2026-11-28 15:41:10.815914
5	5	1	\N	2026	activa	2026-11-28 15:41:10.815914
6	6	2	\N	2026	activa	2026-11-29 17:25:34.741306
7	7	2	\N	2026	activa	2026-11-29 23:48:42.369015
8	4	3	\N	2027	activa	2026-11-30 00:38:18.591673
\.


--
-- Data for Name: mensualidades; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.mensualidades (id_mensualidad, id_matricula, concepto, monto, fecha_emision, fecha_vencimiento, estado_pago) FROM stdin;
2	1	Octubre	350.00	2026-10-01	2026-10-15	vencido
3	1	Diciembre 2026	350.00	2026-11-29	2026-12-09	pendiente
4	2	Diciembre 2026	350.00	2026-11-29	2026-12-09	pendiente
5	3	Diciembre 2026	350.00	2026-11-29	2026-12-09	pendiente
6	4	Diciembre 2026	350.00	2026-11-29	2026-12-09	pendiente
7	5	Diciembre 2026	350.00	2026-11-29	2026-12-09	pendiente
8	6	Diciembre 2026	350.00	2026-11-29	2026-12-09	pendiente
1	1	Noviembre	350.00	2026-11-01	2026-11-15	vencido
9	7	Matrícula 2026	350.00	2026-11-29	2026-12-14	pendiente
10	8	Matrícula 2027	350.00	2026-11-30	2026-12-15	pendiente
\.


--
-- Data for Name: nino_apoderado; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.nino_apoderado (id_nino, id_apoderado, parentesco, es_principal) FROM stdin;
6	1	Padre/Madre	t
7	2	Padre/Madre	t
\.


--
-- Data for Name: ninos; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.ninos (id_nino, nombres, apellidos, fecha_nacimiento, genero, observaciones_medicas, estado_expediente, fecha_registro) FROM stdin;
1	Luna	Quispe	2020-05-10	F	\N	activo	2026-11-28 15:41:10.815914
2	Mateo	Condori	2019-08-15	M	\N	activo	2026-11-28 15:41:10.815914
3	Valeria	Ccorí	2020-01-20	F	\N	activo	2026-11-28 15:41:10.815914
6	Ana	Gonzales	2022-11-01	F	\N	activo	2026-11-28 22:36:11.352231
5	Camila	Flores	2020-03-05	F	\N	egresado	2026-11-28 15:41:10.815914
7	Pepe	Murillo	2022-11-13	M	\N	activo	2026-11-29 23:46:21.841271
4	Santiago	Huamán	2019-11-30	M	\N	activo	2026-11-28 15:41:10.815914
\.


--
-- Data for Name: pagos; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.pagos (id_pago, id_mensualidad, monto_pagado, fecha_pagado, metodo_pago, referencia_operacion, id_usuario_registra) FROM stdin;
\.


--
-- Data for Name: roles; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.roles (id_rol, nombre_rol, descripcion) FROM stdin;
3	Apoderado	Padre o tutor
1	Administrador	Administrador del sistema
2	Docente	Docente de aula
\.


--
-- Data for Name: solicitudes_matricula; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.solicitudes_matricula (id_solicitud, codigo_solicitud, nombres_nino, apellidos_nino, fecha_nacimiento_nino, nombres_apoderado, apellidos_apoderado, telefono_contacto, email_contacto, estado_solicitud, fecha_solicitud, id_evaluador, fecha_revision, observaciones_revision) FROM stdin;
1	SOL-2880	Luciana	Valencia	2023-11-19	Mariana	Campos	981231141	Mariana@gmail.com	aprobada	2026-11-29 21:18:15.91549	\N	\N	\N
2	SOL-5940	Mario	Castañeda	2024-11-01	Luis	Castañeda	988123466	Luis@hotmail.com	rechazada	2026-11-29 23:27:02.110003	\N	\N	\N
3	SOL-4315	Pepe	Murillo	2022-11-13	Dante	Murillo	988712312	Dante@gmail.com	aprobada	2026-11-29 23:41:00.07597	2	2026-11-29 23:45:59.92429	Documentos verificados
\.


--
-- Data for Name: usuarios; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.usuarios (id_usuario, id_rol, id_apoderado, nombres, apellidos, email, password_hash, estado, fecha_creacion) FROM stdin;
2	1	\N	Administrador	MundoWeb	admin@mundoweb.com	$2b$10$2Zezx6k1passsjCPn8oCrevXkvXgtDYJ6c1IG6Q6NFVVEXm17pT.G	activo	2026-11-28 16:45:48.657374
3	1	\N	Pedro	Gallego	Pedro@mundoweb.com	$2b$10$yTkoy16jvWl7T2D/fFE.3uhG1xVlQodd4MAd0WFICUeLuxKfFKY.K	activo	2026-11-28 22:11:15.765075
4	2	\N	Maria	Velasquez	Maria@mundoweb.com	$2b$10$49apI8aH4.lrDRnnz/b6xeTTj6leqRArjg7cwXC92dHC4o8JWPRsC	activo	2026-11-30 01:05:00.848172
\.


--
-- Name: actividades_educativas_id_actividad_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.actividades_educativas_id_actividad_seq', 1, false);


--
-- Name: apoderados_id_apoderado_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.apoderados_id_apoderado_seq', 2, true);


--
-- Name: asistencias_id_asistencia_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.asistencias_id_asistencia_seq', 28, true);


--
-- Name: auditoria_operaciones_id_auditoria_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.auditoria_operaciones_id_auditoria_seq', 1, false);


--
-- Name: chat_messages_id_mensaje_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.chat_messages_id_mensaje_seq', 1, false);


--
-- Name: chat_sessions_id_sesion_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.chat_sessions_id_sesion_seq', 1, false);


--
-- Name: comunicaciones_id_comunicacion_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.comunicaciones_id_comunicacion_seq', 1, false);


--
-- Name: evaluaciones_ingreso_id_evaluacion_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.evaluaciones_ingreso_id_evaluacion_seq', 1, false);


--
-- Name: grupos_id_grupo_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.grupos_id_grupo_seq', 3, true);


--
-- Name: matriculas_id_matricula_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.matriculas_id_matricula_seq', 8, true);


--
-- Name: mensualidades_id_mensualidad_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.mensualidades_id_mensualidad_seq', 10, true);


--
-- Name: ninos_id_nino_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.ninos_id_nino_seq', 7, true);


--
-- Name: pagos_id_pago_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.pagos_id_pago_seq', 1, false);


--
-- Name: roles_id_rol_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.roles_id_rol_seq', 3, true);


--
-- Name: solicitudes_matricula_id_solicitud_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.solicitudes_matricula_id_solicitud_seq', 3, true);


--
-- Name: usuarios_id_usuario_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.usuarios_id_usuario_seq', 4, true);


--
-- Name: actividades_educativas actividades_educativas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.actividades_educativas
    ADD CONSTRAINT actividades_educativas_pkey PRIMARY KEY (id_actividad);


--
-- Name: apoderados apoderados_numero_documento_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.apoderados
    ADD CONSTRAINT apoderados_numero_documento_key UNIQUE (numero_documento);


--
-- Name: apoderados apoderados_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.apoderados
    ADD CONSTRAINT apoderados_pkey PRIMARY KEY (id_apoderado);


--
-- Name: asistencias asistencias_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.asistencias
    ADD CONSTRAINT asistencias_pkey PRIMARY KEY (id_asistencia);


--
-- Name: auditoria_operaciones auditoria_operaciones_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auditoria_operaciones
    ADD CONSTRAINT auditoria_operaciones_pkey PRIMARY KEY (id_auditoria);


--
-- Name: chat_messages chat_messages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_messages
    ADD CONSTRAINT chat_messages_pkey PRIMARY KEY (id_mensaje);


--
-- Name: chat_sessions chat_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_sessions
    ADD CONSTRAINT chat_sessions_pkey PRIMARY KEY (id_sesion);


--
-- Name: comunicaciones comunicaciones_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.comunicaciones
    ADD CONSTRAINT comunicaciones_pkey PRIMARY KEY (id_comunicacion);


--
-- Name: evaluaciones_ingreso evaluaciones_ingreso_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.evaluaciones_ingreso
    ADD CONSTRAINT evaluaciones_ingreso_pkey PRIMARY KEY (id_evaluacion);


--
-- Name: grupos grupos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.grupos
    ADD CONSTRAINT grupos_pkey PRIMARY KEY (id_grupo);


--
-- Name: matriculas matriculas_id_solicitud_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.matriculas
    ADD CONSTRAINT matriculas_id_solicitud_key UNIQUE (id_solicitud);


--
-- Name: matriculas matriculas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.matriculas
    ADD CONSTRAINT matriculas_pkey PRIMARY KEY (id_matricula);


--
-- Name: mensualidades mensualidades_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mensualidades
    ADD CONSTRAINT mensualidades_pkey PRIMARY KEY (id_mensualidad);


--
-- Name: nino_apoderado nino_apoderado_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nino_apoderado
    ADD CONSTRAINT nino_apoderado_pkey PRIMARY KEY (id_nino, id_apoderado);


--
-- Name: ninos ninos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ninos
    ADD CONSTRAINT ninos_pkey PRIMARY KEY (id_nino);


--
-- Name: pagos pagos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pagos
    ADD CONSTRAINT pagos_pkey PRIMARY KEY (id_pago);


--
-- Name: roles roles_nombre_rol_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.roles
    ADD CONSTRAINT roles_nombre_rol_key UNIQUE (nombre_rol);


--
-- Name: roles roles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.roles
    ADD CONSTRAINT roles_pkey PRIMARY KEY (id_rol);


--
-- Name: solicitudes_matricula solicitudes_matricula_codigo_solicitud_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.solicitudes_matricula
    ADD CONSTRAINT solicitudes_matricula_codigo_solicitud_key UNIQUE (codigo_solicitud);


--
-- Name: solicitudes_matricula solicitudes_matricula_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.solicitudes_matricula
    ADD CONSTRAINT solicitudes_matricula_pkey PRIMARY KEY (id_solicitud);


--
-- Name: asistencias uk_nino_fecha; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.asistencias
    ADD CONSTRAINT uk_nino_fecha UNIQUE (id_nino, fecha);


--
-- Name: usuarios usuarios_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuarios
    ADD CONSTRAINT usuarios_email_key UNIQUE (email);


--
-- Name: usuarios usuarios_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuarios
    ADD CONSTRAINT usuarios_pkey PRIMARY KEY (id_usuario);


--
-- Name: chat_sessions trg_chat_sessions_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_chat_sessions_update BEFORE UPDATE ON public.chat_sessions FOR EACH ROW EXECUTE FUNCTION public.fn_actualizar_timestamp();


--
-- Name: actividades_educativas fk_actividad_docente; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.actividades_educativas
    ADD CONSTRAINT fk_actividad_docente FOREIGN KEY (id_docente) REFERENCES public.usuarios(id_usuario) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: actividades_educativas fk_actividad_grupo; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.actividades_educativas
    ADD CONSTRAINT fk_actividad_grupo FOREIGN KEY (id_grupo) REFERENCES public.grupos(id_grupo) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: asistencias fk_asistencia_grupo; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.asistencias
    ADD CONSTRAINT fk_asistencia_grupo FOREIGN KEY (id_grupo) REFERENCES public.grupos(id_grupo) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: asistencias fk_asistencia_nino; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.asistencias
    ADD CONSTRAINT fk_asistencia_nino FOREIGN KEY (id_nino) REFERENCES public.ninos(id_nino) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: asistencias fk_asistencia_usuario; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.asistencias
    ADD CONSTRAINT fk_asistencia_usuario FOREIGN KEY (id_usuario_registra) REFERENCES public.usuarios(id_usuario) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: auditoria_operaciones fk_auditoria_usuario; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auditoria_operaciones
    ADD CONSTRAINT fk_auditoria_usuario FOREIGN KEY (id_usuario) REFERENCES public.usuarios(id_usuario) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: chat_messages fk_chatmensaje_sesion; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_messages
    ADD CONSTRAINT fk_chatmensaje_sesion FOREIGN KEY (id_sesion) REFERENCES public.chat_sessions(id_sesion) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: chat_sessions fk_chatsesion_usuario; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_sessions
    ADD CONSTRAINT fk_chatsesion_usuario FOREIGN KEY (id_usuario) REFERENCES public.usuarios(id_usuario) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: comunicaciones fk_comunicacion_usuario; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.comunicaciones
    ADD CONSTRAINT fk_comunicacion_usuario FOREIGN KEY (id_usuario_crea) REFERENCES public.usuarios(id_usuario) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: evaluaciones_ingreso fk_evaluacion_evaluador; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.evaluaciones_ingreso
    ADD CONSTRAINT fk_evaluacion_evaluador FOREIGN KEY (id_evaluador) REFERENCES public.usuarios(id_usuario) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: evaluaciones_ingreso fk_evaluacion_solicitud; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.evaluaciones_ingreso
    ADD CONSTRAINT fk_evaluacion_solicitud FOREIGN KEY (id_solicitud) REFERENCES public.solicitudes_matricula(id_solicitud) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: matriculas fk_matricula_grupo; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.matriculas
    ADD CONSTRAINT fk_matricula_grupo FOREIGN KEY (id_grupo) REFERENCES public.grupos(id_grupo) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: matriculas fk_matricula_nino; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.matriculas
    ADD CONSTRAINT fk_matricula_nino FOREIGN KEY (id_nino) REFERENCES public.ninos(id_nino) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: matriculas fk_matricula_solicitud; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.matriculas
    ADD CONSTRAINT fk_matricula_solicitud FOREIGN KEY (id_solicitud) REFERENCES public.solicitudes_matricula(id_solicitud) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: mensualidades fk_mensualidad_matricula; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mensualidades
    ADD CONSTRAINT fk_mensualidad_matricula FOREIGN KEY (id_matricula) REFERENCES public.matriculas(id_matricula) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: nino_apoderado fk_ninoapoderado_apoderado; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nino_apoderado
    ADD CONSTRAINT fk_ninoapoderado_apoderado FOREIGN KEY (id_apoderado) REFERENCES public.apoderados(id_apoderado) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: nino_apoderado fk_ninoapoderado_nino; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nino_apoderado
    ADD CONSTRAINT fk_ninoapoderado_nino FOREIGN KEY (id_nino) REFERENCES public.ninos(id_nino) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: pagos fk_pago_mensualidad; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pagos
    ADD CONSTRAINT fk_pago_mensualidad FOREIGN KEY (id_mensualidad) REFERENCES public.mensualidades(id_mensualidad) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: pagos fk_pago_usuario; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pagos
    ADD CONSTRAINT fk_pago_usuario FOREIGN KEY (id_usuario_registra) REFERENCES public.usuarios(id_usuario) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: solicitudes_matricula fk_solicitud_evaluador; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.solicitudes_matricula
    ADD CONSTRAINT fk_solicitud_evaluador FOREIGN KEY (id_evaluador) REFERENCES public.usuarios(id_usuario) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: usuarios fk_usuario_apoderado; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuarios
    ADD CONSTRAINT fk_usuario_apoderado FOREIGN KEY (id_apoderado) REFERENCES public.apoderados(id_apoderado) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: usuarios fk_usuario_rol; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuarios
    ADD CONSTRAINT fk_usuario_rol FOREIGN KEY (id_rol) REFERENCES public.roles(id_rol) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- PostgreSQL database dump complete
--

\unrestrict BTWodkrU7KTZlv3jlLAyDZvSjkVoJzEabtxV0grDpHdS06FczqgZ9u9ofgNw8O7

