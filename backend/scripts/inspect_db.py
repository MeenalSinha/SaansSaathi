import psycopg

url = "postgresql://postgres:Meenal%401710@db.nyonnorejiaqvaejdfqx.supabase.co:5432/postgres"

def main():
    conn = psycopg.connect(url)
    cur = conn.cursor()
    cur.execute("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;")
    tables = [r[0] for r in cur.fetchall()]
    print("PUBLIC TABLES:", tables)
    conn.close()

if __name__ == "__main__":
    main()
