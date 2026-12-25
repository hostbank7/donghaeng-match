#!/usr/bin/env bash
# 로컬 PostgreSQL에 마이그레이션을 적용하고 Supabase 저장소 통합 테스트를 실행합니다.
#   PG_ADMIN_URL=postgres://postgres@127.0.0.1:54322/postgres npm run test:db
# (Storage 마이그레이션(…0002, …0006)은 Supabase 전용이라 건너뜁니다)
set -euo pipefail
cd "$(dirname "$0")/.."
ADMIN_URL="${PG_ADMIN_URL:-postgres://postgres@127.0.0.1:54322/postgres}"
DB_NAME="${TEST_DB_NAME:-market_test}"
TEST_URL="${ADMIN_URL%/*}/${DB_NAME}"

psql "$ADMIN_URL" -qX -v ON_ERROR_STOP=1 -c "drop database if exists ${DB_NAME} with (force)" -c "create database ${DB_NAME}"
psql "$TEST_URL" -qX -v ON_ERROR_STOP=1 \
  -c "set client_min_messages = error" \
  -f scripts/local-supabase-stub.sql \
  -f supabase/migrations/20261216000001_init.sql \
  -f supabase/migrations/20261222000003_street_plan.sql \
  -f supabase/migrations/20261223000004_operations.sql \
  -f supabase/migrations/20261224000005_docs_regions.sql \
  -f supabase/migrations/20261225000007_notifications.sql \
  -f supabase/migrations/20261226000008_accounts.sql \
  -f supabase/migrations/20261227000009_plain_words.sql \
  -f supabase/migrations/20261228000010_host_inquiries.sql \
  -f supabase/migrations/20261229000011_seller_self.sql \
  -f supabase/migrations/20261230000012_payments.sql \
  -f supabase/migrations/20261231000013_seller_category.sql \
  -f supabase/migrations/20270101000014_phone_unique.sql
TEST_DATABASE_URL="$TEST_URL" npx vitest run src/lib/__tests__/supabase.test.ts
