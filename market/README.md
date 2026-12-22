# 마켓메이트 (MVP)

여러 지역에서 동시에 열리는 프리마켓·푸드트럭 행사의 **입점 신청과 부스 배정**을 위한 웹앱입니다.
결제(PG)·정산은 범위 밖이며, 이용료는 안내 문구로만 표시합니다.

## 실행

```bash
cd market
npm install
npm run dev        # http://localhost:3000
npm test           # 규칙 + 로컬 저장소 시나리오 테스트 (vitest)
npm run test:db    # Supabase 저장소 통합 테스트 (로컬 PostgreSQL 필요, 아래 참고)
npm run build && npm start
npm run build:pages  # GitHub Pages용 정적 사이트 → 저장소 루트 marketmate/
```

- 시연 사이트: https://hostbank7.github.io/donghaeng-match/marketmate/ (`main`에 `marketmate/`가 반영되면 열림)
- 정적 호스팅에서도 새로 만든 행사가 열리도록 행사 화면은 `?id=`로 행사를 고릅니다 (`/event?id=e1`, `/admin/events/edit?id=e1`, `/admin/events/print?id=e1`). 주소는 `src/lib/routes.ts`에 모여 있습니다.

- 로그인 대신 상단 **시연 계정 선택**으로 셀러/운영자를 바꿉니다. `↺ 초기화`는 샘플 데이터로 되돌립니다.
- 저장소는 환경변수로 고릅니다.
  - Supabase 값이 없으면 **브라우저 localStorage** (설정 없이 바로 시연)
  - `NEXT_PUBLIC_SUPABASE_URL` + 키가 있으면 **Supabase** (여러 기기에서 같은 데이터, 실시간 반영)
  - 화면 맨 위 검은 띠에 지금 어느 쪽을 쓰는지 표시됩니다.
- 시연 기준일은 `.env.development`의 `NEXT_PUBLIC_DEMO_TODAY=2026-12-16`(화면)과 DB의 `app_config.demo_today`(Supabase)로 고정되어 있습니다.

## Supabase 연결

1. [Supabase](https://supabase.com)에서 프로젝트를 만듭니다.
2. 스키마를 적용합니다. 둘 중 하나:
   - **대시보드**: SQL Editor에 아래 파일을 순서대로 붙여 넣고 실행
     1. `supabase/migrations/20261216000001_init.sql` (테이블·RPC 함수·RLS·실시간)
     2. `supabase/migrations/20261216000002_storage.sql` (도면 이미지 버킷)
     3. `supabase/migrations/20261222000003_street_plan.sql` (거리형 도면 추가)
     4. `supabase/seed.sql` (샘플 데이터)
   - **CLI**: `npx supabase init`(기존 `supabase/` 폴더는 그대로 둠) → `npx supabase link --project-ref <프로젝트 ref>` → `npx supabase db push` → SQL Editor에서 `supabase/seed.sql` 실행
3. `market/.env.local`을 만듭니다 (`.env.example` 참고, git에 올라가지 않음):
   ```bash
   NEXT_PUBLIC_SUPABASE_URL=https://<프로젝트 ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...   # 또는 NEXT_PUBLIC_SUPABASE_ANON_KEY
   ```
4. `npm run dev` → 화면 위 띠에 "Supabase에 저장되며…"가 보이면 연결된 것입니다.

샘플 데이터(`src/lib/data/seed.ts`)를 고쳤다면 `npm run db:seed-sql`로 `supabase/seed.sql`을 다시 만드세요.

### 어떻게 동작하나

- **읽기**: 테이블을 SELECT 해서 앱의 `Database` 스냅샷으로 바꿉니다 (`supabase-repository.ts`, 1000행 단위 페이지 처리).
- **쓰기**: 테이블에 직접 쓰지 않고 **DB 함수(RPC)만** 호출합니다. RLS로 테이블은 읽기만 열려 있습니다.
  `submit_application`, `approve_application`, `reject_application`, `cancel_application`, `cancel_my_application`,
  `reassign_booth`, `save_event`, `delete_event`, `add_penalty`, `reset_demo_data`
- **규칙을 DB가 최종 판단**: 업종 쿼터, 1인 1일 1행사(같은 사업자번호 포함), 부스 점유, 입점 제한, 필수 서류를
  함수 안에서 **행 잠금**과 함께 검사합니다. 여러 셀러가 동시에 신청해도 정원을 넘지 않고, 부분 유니크 인덱스가 한 번 더 막습니다.
  화면의 TS 규칙(`domain/rules.ts`)은 미리 보여 주는 안내용입니다.
- 규칙 위반은 `P0001` 오류로 오고, 화면에는 `DomainError` 메시지로 그대로 표시됩니다.
- **실시간**: Realtime 구독으로 다른 브라우저(관리자/셀러)의 변경이 바로 반영됩니다.
- **도면 이미지**: Storage `floor-plans` 공개 버킷에 올리고 URL만 저장합니다.

### 운영 전 꼭 바꿀 것 (지금은 시연 설정)

- `public.app_config.demo_mode = true`라서 **로그인 없이 누구나 셀러·운영자 기능을 호출할 수 있습니다.**
  운영 전에는 Supabase Auth를 붙이고 `demo_mode`를 `false`로 바꾸세요. 그러면
  - 운영자 함수는 JWT `app_metadata.role = 'admin'`인 사용자만,
  - 셀러 함수는 `sellers.user_id = auth.uid()`인 본인만 호출할 수 있습니다. (`npm run test:db`가 이 동작을 검증)
- 시연 화면은 전체 스냅샷을 읽으므로 셀러 연락처·패널티 이력도 공개 읽기입니다. 운영 시 RLS를 본인/운영자로 좁히세요.
- `app_config.demo_today`를 `null`로 두면 한국 시간 오늘 날짜를 씁니다.

### Supabase 통합 테스트 (`npm run test:db`)

로컬 PostgreSQL(15 이상)에 마이그레이션을 적용하고, `anon` 역할로 RPC를 호출해 같은 시나리오를 돌립니다.
동시 신청(같은 업종·같은 부스), 테이블 직접 쓰기 차단, 시연 모드 해제 시 권한 검사도 확인합니다.
접속 주소는 `PG_ADMIN_URL`(기본 `postgres://postgres@127.0.0.1:54322/postgres`)로 바꿉니다.
`scripts/local-supabase-stub.sql`은 Supabase가 기본 제공하는 역할·`auth.jwt()`만 흉내 내는 테스트용이니 실제 프로젝트에는 적용하지 마세요.

## 구조

```
supabase/
  migrations/…0001_init.sql     테이블 · RPC 함수(규칙 검사) · RLS · 실시간
  migrations/…0002_storage.sql  도면 이미지 버킷
  migrations/…0003_street_plan.sql  거리형 샘플 도면 허용
  seed.sql                      샘플 데이터 (자동 생성)
src/
  lib/
    domain/types.ts     데이터 모델 (MarketEvent, Booth, Application, Seller, CategoryQuota …)
    domain/rules.ts     순수 규칙: 업종 쿼터, 날짜 중복, 부스 상태, 승인/재배정 검사, 공석 안내 문구
    domain/policy.ts    패널티 기준값
    data/repository.ts  저장소 인터페이스 (도메인 명령 단위)
    data/local-repository.ts     localStorage 구현 (+ data/commands.ts)
    data/supabase-repository.ts  Supabase 구현 (SELECT + RPC + Realtime + Storage)
    data/index.ts       환경변수로 구현 선택
    data/seed.ts        샘플 데이터 (서울·경기·인천 행사 8곳, 부스 128개, 셀러 22명, 신청 38건)
    services.ts         화면이 호출하는 진입점
  components/, app/     화면 (아래 표)
```

| 경로 | 화면 |
|---|---|
| `/` | 셀러: 통합 행사 공지 보드 |
| `/event?id=` | 셀러: 부스 배치도 + 신청서 |
| `/my` | 셀러: 내 신청 현황 · 패널티 안내 |
| `/admin` | 관리자: 다지점 통합 관제 |
| `/admin/applications` | 관리자: 승인/반려 · 부스 재배정 · 확정 취소 · 노쇼 기록 |
| `/admin/events`, `/new`, `/edit?id=` | 관리자: 행사 등록 · 도면 부스 에디터 · 업종 쿼터 |
| `/admin/events/print?id=` | 관리자: 현장 배치표 (인쇄) |
| `/admin/recruit` | 관리자: 공석 모집 안내 생성기 |
| `/admin/sellers` | 관리자: 경고/노쇼/입점 제한 |

## 핵심 규칙

| 규칙 | 내용 |
|---|---|
| 업종 쿼터 | 행사마다 업종별 최대 팀 수. 차감 기준은 행사별로 **신청+확정(점유)** 또는 **확정만** 선택. 다 차면 자동 `마감`, 신규 신청 차단 |
| 1인 1일 1행사 | 날짜(기간)가 겹치는 다른 행사에 대기/확정 신청이 있으면 차단. **같은 사업자번호의 다른 계정**도 같은 셀러로 봄 |
| 구역 | 푸드트럭 업종은 푸드트럭 존, 일반 업종은 일반 존 부스만 신청 가능 |
| 흐름 | 부스 선택 → `신청 대기`(부스·쿼터 점유) → 관리자 `승인`=입점 확정 / `반려`(사유 필수)=부스·쿼터 다시 열림 |
| 패널티 | 경고·노쇼 횟수, 입점 제한(기한). 노쇼 2회 또는 경고 3회면 자동 90일 제한 (운영자가 해제하면 다음 경고/노쇼 전까지 유지) |

## 테스트 시나리오 (샘플 데이터 기준)

샘플 행사는 실제 장소를 무대로 한 가상 일정입니다 (데모 기준일 2026-12-16).

| 지역 | 행사 | 날짜 | 도면 |
| --- | --- | --- | --- |
| 인천 중구 | 월미도 연말 바다 야시장 | 12/26 | 물가 산책로형 |
| 인천 연수구 | 송도 센트럴파크 크리스마스 마켓 | 12/26~27 | 공원형 |
| 서울 마포구 | 연남동 경의선숲길 골목마켓 | 12/27 | 거리형 |
| 경기 고양시 | 일산호수공원 새해 알뜰장터 (확정 기준) | 1/9 | 주차장형 |
| 서울 성동구 | 서울숲 겨울 플리마켓 | 1/9 | 공원형 |
| 서울 송파구 | 올림픽공원 새해맞이 마켓 (확정 기준) | 1/16 | 공원형 |
| 경기 수원시 | 광교호수공원 주말 호숫가 마켓 | 1/23~24 | 물가 산책로형 |
| 경기 성남시 | 분당 율동공원 로컬 장터 | 1/30 | 공원형 |

1. **업종 중복 차단**: 계정 `도윤 분식트럭` → 월미도 야시장. 분식(1/1)이 마감이라 신청서가 막힙니다. 커피/음료도 확정1+대기1로 마감입니다.
2. **동일 날짜 중복 차단**: 계정 `하늘 츄러스` → 월미도(12/26) F-03에 디저트로 신청 → 송도 마켓(12/26~27)을 열면 "1인 1일 1행사" 안내와 함께 막힙니다. 홈 카드에도 경고가 뜹니다. 날짜가 다른 일산호수공원 장터는 신청됩니다. 연남동 골목마켓(12/27)도 송도와 날짜가 겹칩니다.
3. **승인/반려 반영**: 운영자 → 신청 관리에서 하늘 츄러스를 반려(사유 선택) → 셀러 화면에서 F-03이 다시 초록, 디저트 쿼터가 다시 열리고, `내 신청 현황`에 반려 사유가 보입니다. 세진 레모네이드를 승인하면 F-04가 `입점 확정`(남색)이 됩니다.
4. **확정 기준 쿼터**: 일산호수공원 장터와 올림픽공원 마켓은 확정만 셉니다. 커피 대기 건이 있어도 다른 커피 셀러가 신청할 수 있지만, 한 건이 승인되면 나머지는 승인 버튼이 막힙니다.
5. **입점 제한**: 계정 `🚫 재석 커피`는 노쇼 2회로 제한되어 모든 행사 신청이 막힙니다.
6. **도면 에디터**: 행사·도면 → 행사 선택 → 빈 곳 클릭으로 부스 추가, 드래그로 이동, 저장 → 셀러 화면에 바로 반영. 신청이 있는 부스는 삭제할 수 없습니다.
7. **공석 안내/배치표**: 공석 안내에서 행사를 고르면 마감 업종을 뺀 문구가 생성되고 복사됩니다. 배치표에서 `인쇄 / PDF 저장`.

`npm test`(로컬 저장소)와 `npm run test:db`(Supabase 저장소)가 같은 시나리오로 1~6번을 검증합니다.
