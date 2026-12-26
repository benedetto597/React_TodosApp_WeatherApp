-- Esquema que creó `synchronize` con TypeORM 0.2 (pg_dump de una base local).
CREATE TABLE public.todos (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title character varying(50) NOT NULL,
    description character varying(255) NOT NULL,
    completed boolean DEFAULT false NOT NULL,
    "isSeed" boolean DEFAULT false NOT NULL,
    "createdAt" timestamp with time zone DEFAULT now() NOT NULL,
    "updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.todos
    ADD CONSTRAINT "PK_ca8cafd59ca6faaf67995344225" PRIMARY KEY (id);
