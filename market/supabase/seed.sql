-- 자동 생성 파일입니다. 직접 고치지 말고 `npm run db:seed-sql` 로 다시 만드세요.
-- 원본: src/lib/data/seed.ts
select public.reset_demo_data($seed${
  "version": 10,
  "categories": [
    {
      "id": "c-bunsik",
      "name": "분식",
      "emoji": "🍢",
      "zone": "FOOD_TRUCK"
    },
    {
      "id": "c-coffee",
      "name": "커피/음료",
      "emoji": "☕",
      "zone": "FOOD_TRUCK"
    },
    {
      "id": "c-skewer",
      "name": "닭꼬치/튀김",
      "emoji": "🍗",
      "zone": "FOOD_TRUCK"
    },
    {
      "id": "c-dessert",
      "name": "디저트/간식",
      "emoji": "🧁",
      "zone": "FOOD_TRUCK"
    },
    {
      "id": "c-meal",
      "name": "식사류(버거·덮밥)",
      "emoji": "🍔",
      "zone": "FOOD_TRUCK"
    },
    {
      "id": "c-craft",
      "name": "수공예/일반부스",
      "emoji": "🧶",
      "zone": "GENERAL"
    },
    {
      "id": "c-fashion",
      "name": "의류/잡화",
      "emoji": "👜",
      "zone": "GENERAL"
    },
    {
      "id": "c-kids",
      "name": "체험/키즈",
      "emoji": "🎈",
      "zone": "GENERAL"
    },
    {
      "id": "c-farm",
      "name": "농산물/가공식품",
      "emoji": "🥬",
      "zone": "GENERAL"
    }
  ],
  "events": [
    {
      "id": "e1",
      "name": "월미도 연말 바다 야시장",
      "region": "인천 중구",
      "venue": "월미도 문화의거리 해안산책로",
      "address": "인천 중구 월미문화로 일대",
      "startDate": "2026-12-26",
      "endDate": "2026-12-26",
      "startTime": "15:00",
      "endTime": "22:00",
      "applyDeadline": "2026-12-22",
      "description": "바다를 보며 즐기는 연말 야시장. 해 질 녘 방문객이 가장 많으며, 푸드트럭은 14시까지 입차 완료해 주세요.",
      "status": "OPEN",
      "floorPlan": {
        "sample": "waterfront"
      },
      "quotaCountMode": "OCCUPIED",
      "quotas": [
        {
          "categoryId": "c-bunsik",
          "maxTeams": 1
        },
        {
          "categoryId": "c-coffee",
          "maxTeams": 2
        },
        {
          "categoryId": "c-skewer",
          "maxTeams": 1
        },
        {
          "categoryId": "c-dessert",
          "maxTeams": 1
        },
        {
          "categoryId": "c-meal",
          "maxTeams": 1
        },
        {
          "categoryId": "c-craft",
          "maxTeams": 5
        },
        {
          "categoryId": "c-fashion",
          "maxTeams": 2
        },
        {
          "categoryId": "c-kids",
          "maxTeams": 2
        }
      ],
      "feeNote": "푸드트럭 5만원 · 일반부스 3만원",
      "createdAt": "2026-11-20T09:00:00.000Z",
      "guide": "▶ 입차: 14:00까지 (늦으면 차량 진입이 막힐 수 있어요)\n▶ 장소: 월미도 문화의거리 해안산책로 — 도착하면 운영 부스에서 체크인\n▶ 준비물: 테이블·조명·연장선, 쓰레기봉투, 사업자등록증 사본\n▶ 철수: 22:00 종료 후 30분 안에 완료",
      "fieldContact": "현장 매니저 한바다 010-3300-1001",
      "payAccount": "국민은행 000000-00-000000 (주)마켓메이트 · 시연용"
    },
    {
      "id": "e2",
      "name": "송도 센트럴파크 크리스마스 마켓",
      "region": "인천 연수구",
      "venue": "송도 센트럴파크 잔디광장",
      "address": "인천 연수구 송도동 센트럴파크 일대",
      "startDate": "2026-12-26",
      "endDate": "2026-12-27",
      "startTime": "12:00",
      "endTime": "20:00",
      "applyDeadline": "2026-12-21",
      "description": "이틀간 열리는 크리스마스 마켓. 양일 모두 참여 가능한 셀러만 신청해 주세요. 18시 포토존 점등.",
      "status": "OPEN",
      "floorPlan": {
        "sample": "park"
      },
      "quotaCountMode": "OCCUPIED",
      "quotas": [
        {
          "categoryId": "c-bunsik",
          "maxTeams": 1
        },
        {
          "categoryId": "c-coffee",
          "maxTeams": 2
        },
        {
          "categoryId": "c-skewer",
          "maxTeams": 1
        },
        {
          "categoryId": "c-dessert",
          "maxTeams": 2
        },
        {
          "categoryId": "c-meal",
          "maxTeams": 1
        },
        {
          "categoryId": "c-craft",
          "maxTeams": 5
        },
        {
          "categoryId": "c-fashion",
          "maxTeams": 3
        },
        {
          "categoryId": "c-kids",
          "maxTeams": 2
        }
      ],
      "feeNote": "푸드트럭 8만원(2일) · 일반부스 5만원(2일)",
      "createdAt": "2026-11-25T09:00:00.000Z",
      "guide": "▶ 입차: 11:00까지 (늦으면 차량 진입이 막힐 수 있어요)\n▶ 장소: 송도 센트럴파크 잔디광장 — 도착하면 운영 부스에서 체크인\n▶ 준비물: 테이블·조명·연장선, 쓰레기봉투, 사업자등록증 사본\n▶ 철수: 20:00 종료 후 30분 안에 완료",
      "fieldContact": "현장 매니저 송도윤 010-3300-1002",
      "payAccount": "국민은행 000000-00-000000 (주)마켓메이트 · 시연용"
    },
    {
      "id": "e3",
      "name": "일산호수공원 새해 알뜰장터",
      "region": "경기 고양시",
      "venue": "일산호수공원 주차장 구역",
      "address": "경기 고양시 일산동구 호수로 일대",
      "startDate": "2027-01-09",
      "endDate": "2027-01-09",
      "startTime": "10:00",
      "endTime": "17:00",
      "applyDeadline": "2027-01-05",
      "description": "가족 단위 방문객 중심의 생활 장터. 소음 민원 방지를 위해 발전기 사용 불가(전기 제공 부스만 이용).",
      "status": "OPEN",
      "floorPlan": {
        "sample": "apartment"
      },
      "quotaCountMode": "APPROVED",
      "quotas": [
        {
          "categoryId": "c-bunsik",
          "maxTeams": 1
        },
        {
          "categoryId": "c-coffee",
          "maxTeams": 1
        },
        {
          "categoryId": "c-skewer",
          "maxTeams": 1
        },
        {
          "categoryId": "c-meal",
          "maxTeams": 1
        },
        {
          "categoryId": "c-farm",
          "maxTeams": 4
        },
        {
          "categoryId": "c-craft",
          "maxTeams": 3
        },
        {
          "categoryId": "c-fashion",
          "maxTeams": 3
        },
        {
          "categoryId": "c-kids",
          "maxTeams": 2
        }
      ],
      "feeNote": "일반부스 2만원 · 푸드트럭 4만원",
      "createdAt": "2026-12-01T09:00:00.000Z",
      "guide": "▶ 입차: 09:00까지 (늦으면 차량 진입이 막힐 수 있어요)\n▶ 장소: 일산호수공원 주차장 구역 — 도착하면 운영 부스에서 체크인\n▶ 준비물: 테이블·조명·연장선, 쓰레기봉투, 사업자등록증 사본\n▶ 철수: 17:00 종료 후 30분 안에 완료",
      "payAccount": "국민은행 000000-00-000000 (주)마켓메이트 · 시연용"
    },
    {
      "id": "e4",
      "name": "서울숲 겨울 플리마켓",
      "region": "서울 성동구",
      "venue": "서울숲 가족마당",
      "address": "서울 성동구 뚝섬로 273 (서울숲)",
      "startDate": "2027-01-09",
      "endDate": "2027-01-09",
      "startTime": "11:00",
      "endTime": "18:00",
      "applyDeadline": "2027-01-04",
      "description": "성수동 인근 주말 나들이객이 많은 플리마켓. 친환경 포장재 사용 셀러를 우대합니다.",
      "status": "OPEN",
      "floorPlan": {
        "sample": "park"
      },
      "quotaCountMode": "OCCUPIED",
      "quotas": [
        {
          "categoryId": "c-bunsik",
          "maxTeams": 1
        },
        {
          "categoryId": "c-coffee",
          "maxTeams": 2
        },
        {
          "categoryId": "c-dessert",
          "maxTeams": 2
        },
        {
          "categoryId": "c-meal",
          "maxTeams": 1
        },
        {
          "categoryId": "c-craft",
          "maxTeams": 5
        },
        {
          "categoryId": "c-fashion",
          "maxTeams": 3
        },
        {
          "categoryId": "c-kids",
          "maxTeams": 2
        }
      ],
      "feeNote": "푸드트럭 7만원 · 일반부스 4만원",
      "createdAt": "2026-12-02T09:00:00.000Z",
      "guide": "▶ 입차: 10:00까지 (늦으면 차량 진입이 막힐 수 있어요)\n▶ 장소: 서울숲 가족마당 — 도착하면 운영 부스에서 체크인\n▶ 준비물: 테이블·조명·연장선, 쓰레기봉투, 사업자등록증 사본\n▶ 철수: 18:00 종료 후 30분 안에 완료",
      "fieldContact": "현장 매니저 서은숲 010-3300-1004",
      "payAccount": "국민은행 000000-00-000000 (주)마켓메이트 · 시연용"
    },
    {
      "id": "e5",
      "name": "연남동 경의선숲길 골목마켓",
      "region": "서울 마포구",
      "venue": "경의선숲길 연남동 구간",
      "address": "서울 마포구 연남동 경의선숲길 일대",
      "startDate": "2026-12-27",
      "endDate": "2026-12-27",
      "startTime": "13:00",
      "endTime": "20:00",
      "applyDeadline": "2026-12-23",
      "description": "산책로를 따라 열리는 골목 마켓. 보행로 확보를 위해 부스 밖 진열은 금지됩니다.",
      "status": "OPEN",
      "floorPlan": {
        "sample": "street"
      },
      "quotaCountMode": "OCCUPIED",
      "quotas": [
        {
          "categoryId": "c-coffee",
          "maxTeams": 1
        },
        {
          "categoryId": "c-dessert",
          "maxTeams": 1
        },
        {
          "categoryId": "c-skewer",
          "maxTeams": 1
        },
        {
          "categoryId": "c-meal",
          "maxTeams": 1
        },
        {
          "categoryId": "c-craft",
          "maxTeams": 4
        },
        {
          "categoryId": "c-fashion",
          "maxTeams": 3
        },
        {
          "categoryId": "c-kids",
          "maxTeams": 1
        }
      ],
      "feeNote": "일반부스 4만원 · 푸드트럭 6만원",
      "createdAt": "2026-12-03T09:00:00.000Z",
      "guide": "▶ 입차: 12:00까지 (늦으면 차량 진입이 막힐 수 있어요)\n▶ 장소: 경의선숲길 연남동 구간 — 도착하면 운영 부스에서 체크인\n▶ 준비물: 테이블·조명·연장선, 쓰레기봉투, 사업자등록증 사본\n▶ 철수: 20:00 종료 후 30분 안에 완료",
      "payAccount": "국민은행 000000-00-000000 (주)마켓메이트 · 시연용"
    },
    {
      "id": "e6",
      "name": "올림픽공원 새해맞이 마켓",
      "region": "서울 송파구",
      "venue": "올림픽공원 평화의광장",
      "address": "서울 송파구 올림픽로 424 (올림픽공원)",
      "startDate": "2027-01-16",
      "endDate": "2027-01-16",
      "startTime": "11:00",
      "endTime": "19:00",
      "applyDeadline": "2027-01-10",
      "description": "넓은 광장에서 열리는 새해 마켓. 승인 확정 기준으로 정원을 관리하므로 신청은 정원보다 많이 받을 수 있어요.",
      "status": "OPEN",
      "floorPlan": {
        "sample": "park"
      },
      "quotaCountMode": "APPROVED",
      "quotas": [
        {
          "categoryId": "c-bunsik",
          "maxTeams": 1
        },
        {
          "categoryId": "c-coffee",
          "maxTeams": 2
        },
        {
          "categoryId": "c-skewer",
          "maxTeams": 1
        },
        {
          "categoryId": "c-dessert",
          "maxTeams": 1
        },
        {
          "categoryId": "c-meal",
          "maxTeams": 2
        },
        {
          "categoryId": "c-craft",
          "maxTeams": 5
        },
        {
          "categoryId": "c-fashion",
          "maxTeams": 2
        },
        {
          "categoryId": "c-kids",
          "maxTeams": 3
        }
      ],
      "feeNote": "푸드트럭 7만원 · 일반부스 4만원",
      "createdAt": "2026-12-05T09:00:00.000Z",
      "guide": "▶ 입차: 10:00까지 (늦으면 차량 진입이 막힐 수 있어요)\n▶ 장소: 올림픽공원 평화의광장 — 도착하면 운영 부스에서 체크인\n▶ 준비물: 테이블·조명·연장선, 쓰레기봉투, 사업자등록증 사본\n▶ 철수: 19:00 종료 후 30분 안에 완료",
      "payAccount": "국민은행 000000-00-000000 (주)마켓메이트 · 시연용"
    },
    {
      "id": "e7",
      "name": "광교호수공원 주말 호숫가 마켓",
      "region": "경기 수원시",
      "venue": "광교호수공원 호숫가 산책로",
      "address": "경기 수원시 영통구 광교호수공원 일대",
      "startDate": "2027-01-23",
      "endDate": "2027-01-24",
      "startTime": "11:00",
      "endTime": "18:00",
      "applyDeadline": "2027-01-17",
      "description": "토·일 이틀 운영. 호숫가 데크 위 부스는 고정 장치 사용이 제한됩니다.",
      "status": "OPEN",
      "floorPlan": {
        "sample": "waterfront"
      },
      "quotaCountMode": "OCCUPIED",
      "quotas": [
        {
          "categoryId": "c-bunsik",
          "maxTeams": 1
        },
        {
          "categoryId": "c-coffee",
          "maxTeams": 2
        },
        {
          "categoryId": "c-skewer",
          "maxTeams": 1
        },
        {
          "categoryId": "c-dessert",
          "maxTeams": 1
        },
        {
          "categoryId": "c-meal",
          "maxTeams": 1
        },
        {
          "categoryId": "c-craft",
          "maxTeams": 5
        },
        {
          "categoryId": "c-fashion",
          "maxTeams": 2
        },
        {
          "categoryId": "c-kids",
          "maxTeams": 2
        }
      ],
      "feeNote": "푸드트럭 9만원(2일) · 일반부스 6만원(2일)",
      "createdAt": "2026-12-08T09:00:00.000Z",
      "guide": "▶ 입차: 10:00까지 (늦으면 차량 진입이 막힐 수 있어요)\n▶ 장소: 광교호수공원 호숫가 산책로 — 도착하면 운영 부스에서 체크인\n▶ 준비물: 테이블·조명·연장선, 쓰레기봉투, 사업자등록증 사본\n▶ 철수: 18:00 종료 후 30분 안에 완료",
      "payAccount": "국민은행 000000-00-000000 (주)마켓메이트 · 시연용"
    },
    {
      "id": "e8",
      "name": "분당 율동공원 로컬 장터",
      "region": "경기 성남시",
      "venue": "율동공원 잔디광장",
      "address": "경기 성남시 분당구 율동공원 일대",
      "startDate": "2027-01-30",
      "endDate": "2027-01-30",
      "startTime": "10:00",
      "endTime": "16:00",
      "applyDeadline": "2027-01-26",
      "description": "지역 농가·공방 중심의 로컬 장터. 농산물/가공식품 셀러를 우선 모집합니다.",
      "status": "OPEN",
      "floorPlan": {
        "sample": "park"
      },
      "quotaCountMode": "OCCUPIED",
      "quotas": [
        {
          "categoryId": "c-bunsik",
          "maxTeams": 1
        },
        {
          "categoryId": "c-coffee",
          "maxTeams": 1
        },
        {
          "categoryId": "c-dessert",
          "maxTeams": 1
        },
        {
          "categoryId": "c-meal",
          "maxTeams": 1
        },
        {
          "categoryId": "c-farm",
          "maxTeams": 3
        },
        {
          "categoryId": "c-craft",
          "maxTeams": 4
        },
        {
          "categoryId": "c-kids",
          "maxTeams": 2
        }
      ],
      "feeNote": "일반부스 3만원 · 푸드트럭 5만원",
      "createdAt": "2026-12-10T09:00:00.000Z",
      "guide": "▶ 입차: 09:00까지 (늦으면 차량 진입이 막힐 수 있어요)\n▶ 장소: 율동공원 잔디광장 — 도착하면 운영 부스에서 체크인\n▶ 준비물: 테이블·조명·연장선, 쓰레기봉투, 사업자등록증 사본\n▶ 철수: 16:00 종료 후 30분 안에 완료",
      "payAccount": "국민은행 000000-00-000000 (주)마켓메이트 · 시연용"
    },
    {
      "id": "e9",
      "name": "부평 문화의거리 연말 장터",
      "region": "인천 부평구",
      "venue": "부평 문화의거리 보행로",
      "address": "인천 부평구 부평문화로 일대",
      "startDate": "2026-12-16",
      "endDate": "2026-12-16",
      "startTime": "14:00",
      "endTime": "21:00",
      "applyDeadline": "2026-12-11",
      "description": "오늘 진행 중인 행사입니다. 운영 화면에서 체크인과 노쇼 처리를 시연할 수 있어요.",
      "status": "CLOSED",
      "floorPlan": {
        "sample": "street"
      },
      "quotaCountMode": "OCCUPIED",
      "quotas": [
        {
          "categoryId": "c-bunsik",
          "maxTeams": 1
        },
        {
          "categoryId": "c-coffee",
          "maxTeams": 1
        },
        {
          "categoryId": "c-craft",
          "maxTeams": 4
        },
        {
          "categoryId": "c-fashion",
          "maxTeams": 2
        },
        {
          "categoryId": "c-farm",
          "maxTeams": 2
        }
      ],
      "feeNote": "일반부스 3만원 · 푸드트럭 5만원",
      "createdAt": "2026-11-15T09:00:00.000Z",
      "guide": "▶ 입차: 13:00까지 (늦으면 차량 진입이 막힐 수 있어요)\n▶ 장소: 부평 문화의거리 보행로 — 도착하면 운영 부스에서 체크인\n▶ 준비물: 테이블·조명·연장선, 쓰레기봉투, 사업자등록증 사본\n▶ 철수: 21:00 종료 후 30분 안에 완료",
      "payAccount": "국민은행 000000-00-000000 (주)마켓메이트 · 시연용"
    }
  ],
  "booths": [
    {
      "id": "e1-F1",
      "eventId": "e1",
      "number": "F-01",
      "zone": "FOOD_TRUCK",
      "x": 6,
      "y": 12,
      "w": 11,
      "h": 15,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false,
      "memo": "입구 정면, 380V 전기 가능"
    },
    {
      "id": "e1-F2",
      "eventId": "e1",
      "number": "F-02",
      "zone": "FOOD_TRUCK",
      "x": 20.5,
      "y": 12,
      "w": 11,
      "h": 15,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e1-F3",
      "eventId": "e1",
      "number": "F-03",
      "zone": "FOOD_TRUCK",
      "x": 35,
      "y": 12,
      "w": 11,
      "h": 15,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e1-F4",
      "eventId": "e1",
      "number": "F-04",
      "zone": "FOOD_TRUCK",
      "x": 49.5,
      "y": 12,
      "w": 11,
      "h": 15,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e1-F5",
      "eventId": "e1",
      "number": "F-05",
      "zone": "FOOD_TRUCK",
      "x": 64,
      "y": 12,
      "w": 11,
      "h": 15,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e1-F6",
      "eventId": "e1",
      "number": "F-06",
      "zone": "FOOD_TRUCK",
      "x": 78.5,
      "y": 12,
      "w": 11,
      "h": 15,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false,
      "memo": "화장실 옆, 진입로 좁음(1톤 이하)"
    },
    {
      "id": "e1-G1",
      "eventId": "e1",
      "number": "G-01",
      "zone": "GENERAL",
      "x": 10,
      "y": 44,
      "w": 10,
      "h": 11,
      "hasPower": true,
      "vehicleAccess": false,
      "blocked": false,
      "memo": "전기 1구(500W)"
    },
    {
      "id": "e1-G2",
      "eventId": "e1",
      "number": "G-02",
      "zone": "GENERAL",
      "x": 26,
      "y": 44,
      "w": 10,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e1-G3",
      "eventId": "e1",
      "number": "G-03",
      "zone": "GENERAL",
      "x": 42,
      "y": 44,
      "w": 10,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e1-G4",
      "eventId": "e1",
      "number": "G-04",
      "zone": "GENERAL",
      "x": 58,
      "y": 44,
      "w": 10,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e1-G5",
      "eventId": "e1",
      "number": "G-05",
      "zone": "GENERAL",
      "x": 74,
      "y": 44,
      "w": 10,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e1-G6",
      "eventId": "e1",
      "number": "G-06",
      "zone": "GENERAL",
      "x": 10,
      "y": 60,
      "w": 10,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e1-G7",
      "eventId": "e1",
      "number": "G-07",
      "zone": "GENERAL",
      "x": 26,
      "y": 60,
      "w": 10,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e1-G8",
      "eventId": "e1",
      "number": "G-08",
      "zone": "GENERAL",
      "x": 42,
      "y": 60,
      "w": 10,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e1-G9",
      "eventId": "e1",
      "number": "G-09",
      "zone": "GENERAL",
      "x": 58,
      "y": 60,
      "w": 10,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e1-G10",
      "eventId": "e1",
      "number": "G-10",
      "zone": "GENERAL",
      "x": 74,
      "y": 60,
      "w": 10,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": true,
      "memo": "소화전 앞 — 이용 불가"
    },
    {
      "id": "e2-F1",
      "eventId": "e2",
      "number": "F-01",
      "zone": "FOOD_TRUCK",
      "x": 4,
      "y": 8,
      "w": 13,
      "h": 12,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false,
      "memo": "공원 동문 진입, 전기 220V"
    },
    {
      "id": "e2-F2",
      "eventId": "e2",
      "number": "F-02",
      "zone": "FOOD_TRUCK",
      "x": 4,
      "y": 25,
      "w": 13,
      "h": 12,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e2-F3",
      "eventId": "e2",
      "number": "F-03",
      "zone": "FOOD_TRUCK",
      "x": 4,
      "y": 42,
      "w": 13,
      "h": 12,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e2-F4",
      "eventId": "e2",
      "number": "F-04",
      "zone": "FOOD_TRUCK",
      "x": 4,
      "y": 59,
      "w": 13,
      "h": 12,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e2-F5",
      "eventId": "e2",
      "number": "F-05",
      "zone": "FOOD_TRUCK",
      "x": 4,
      "y": 76,
      "w": 13,
      "h": 12,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e2-G1",
      "eventId": "e2",
      "number": "G-01",
      "zone": "GENERAL",
      "x": 26,
      "y": 18,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e2-G2",
      "eventId": "e2",
      "number": "G-02",
      "zone": "GENERAL",
      "x": 39,
      "y": 18,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e2-G3",
      "eventId": "e2",
      "number": "G-03",
      "zone": "GENERAL",
      "x": 52,
      "y": 18,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e2-G4",
      "eventId": "e2",
      "number": "G-04",
      "zone": "GENERAL",
      "x": 65,
      "y": 18,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e2-G5",
      "eventId": "e2",
      "number": "G-05",
      "zone": "GENERAL",
      "x": 26,
      "y": 42,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e2-G6",
      "eventId": "e2",
      "number": "G-06",
      "zone": "GENERAL",
      "x": 39,
      "y": 42,
      "w": 9.5,
      "h": 11,
      "hasPower": true,
      "vehicleAccess": false,
      "blocked": false,
      "memo": "포토존 옆 — 유동인구 많음"
    },
    {
      "id": "e2-G7",
      "eventId": "e2",
      "number": "G-07",
      "zone": "GENERAL",
      "x": 52,
      "y": 42,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e2-G8",
      "eventId": "e2",
      "number": "G-08",
      "zone": "GENERAL",
      "x": 65,
      "y": 42,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e2-G9",
      "eventId": "e2",
      "number": "G-09",
      "zone": "GENERAL",
      "x": 26,
      "y": 66,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e2-G10",
      "eventId": "e2",
      "number": "G-10",
      "zone": "GENERAL",
      "x": 39,
      "y": 66,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e2-G11",
      "eventId": "e2",
      "number": "G-11",
      "zone": "GENERAL",
      "x": 52,
      "y": 66,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e2-G12",
      "eventId": "e2",
      "number": "G-12",
      "zone": "GENERAL",
      "x": 65,
      "y": 66,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": true,
      "memo": "잔디 보호구역 — 이용 불가"
    },
    {
      "id": "e3-F1",
      "eventId": "e3",
      "number": "F-01",
      "zone": "FOOD_TRUCK",
      "x": 10,
      "y": 10,
      "w": 14,
      "h": 15,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e3-F2",
      "eventId": "e3",
      "number": "F-02",
      "zone": "FOOD_TRUCK",
      "x": 31,
      "y": 10,
      "w": 14,
      "h": 15,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e3-F3",
      "eventId": "e3",
      "number": "F-03",
      "zone": "FOOD_TRUCK",
      "x": 52,
      "y": 10,
      "w": 14,
      "h": 15,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e3-F4",
      "eventId": "e3",
      "number": "F-04",
      "zone": "FOOD_TRUCK",
      "x": 73,
      "y": 10,
      "w": 14,
      "h": 15,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false,
      "memo": "주차장 출구 옆 — 높이 2.3m 제한"
    },
    {
      "id": "e3-G1",
      "eventId": "e3",
      "number": "G-01",
      "zone": "GENERAL",
      "x": 12,
      "y": 48,
      "w": 11,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e3-G2",
      "eventId": "e3",
      "number": "G-02",
      "zone": "GENERAL",
      "x": 32,
      "y": 48,
      "w": 11,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e3-G3",
      "eventId": "e3",
      "number": "G-03",
      "zone": "GENERAL",
      "x": 52,
      "y": 48,
      "w": 11,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e3-G4",
      "eventId": "e3",
      "number": "G-04",
      "zone": "GENERAL",
      "x": 72,
      "y": 48,
      "w": 11,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e3-G5",
      "eventId": "e3",
      "number": "G-05",
      "zone": "GENERAL",
      "x": 12,
      "y": 68,
      "w": 11,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e3-G6",
      "eventId": "e3",
      "number": "G-06",
      "zone": "GENERAL",
      "x": 32,
      "y": 68,
      "w": 11,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e3-G7",
      "eventId": "e3",
      "number": "G-07",
      "zone": "GENERAL",
      "x": 52,
      "y": 68,
      "w": 11,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e3-G8",
      "eventId": "e3",
      "number": "G-08",
      "zone": "GENERAL",
      "x": 72,
      "y": 68,
      "w": 11,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": true,
      "memo": "보행자 출입 동선 확보"
    },
    {
      "id": "e4-F1",
      "eventId": "e4",
      "number": "F-01",
      "zone": "FOOD_TRUCK",
      "x": 4,
      "y": 8,
      "w": 13,
      "h": 12,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e4-F2",
      "eventId": "e4",
      "number": "F-02",
      "zone": "FOOD_TRUCK",
      "x": 4,
      "y": 25,
      "w": 13,
      "h": 12,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e4-F3",
      "eventId": "e4",
      "number": "F-03",
      "zone": "FOOD_TRUCK",
      "x": 4,
      "y": 42,
      "w": 13,
      "h": 12,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e4-F4",
      "eventId": "e4",
      "number": "F-04",
      "zone": "FOOD_TRUCK",
      "x": 4,
      "y": 59,
      "w": 13,
      "h": 12,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e4-F5",
      "eventId": "e4",
      "number": "F-05",
      "zone": "FOOD_TRUCK",
      "x": 4,
      "y": 76,
      "w": 13,
      "h": 12,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false,
      "memo": "성수동 방향 출입구, 전기 220V"
    },
    {
      "id": "e4-G1",
      "eventId": "e4",
      "number": "G-01",
      "zone": "GENERAL",
      "x": 26,
      "y": 18,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e4-G2",
      "eventId": "e4",
      "number": "G-02",
      "zone": "GENERAL",
      "x": 39,
      "y": 18,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e4-G3",
      "eventId": "e4",
      "number": "G-03",
      "zone": "GENERAL",
      "x": 52,
      "y": 18,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e4-G4",
      "eventId": "e4",
      "number": "G-04",
      "zone": "GENERAL",
      "x": 65,
      "y": 18,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": true,
      "memo": "나무 보호 — 이용 불가"
    },
    {
      "id": "e4-G5",
      "eventId": "e4",
      "number": "G-05",
      "zone": "GENERAL",
      "x": 26,
      "y": 42,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e4-G6",
      "eventId": "e4",
      "number": "G-06",
      "zone": "GENERAL",
      "x": 39,
      "y": 42,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e4-G7",
      "eventId": "e4",
      "number": "G-07",
      "zone": "GENERAL",
      "x": 52,
      "y": 42,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e4-G8",
      "eventId": "e4",
      "number": "G-08",
      "zone": "GENERAL",
      "x": 65,
      "y": 42,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e4-G9",
      "eventId": "e4",
      "number": "G-09",
      "zone": "GENERAL",
      "x": 26,
      "y": 66,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e4-G10",
      "eventId": "e4",
      "number": "G-10",
      "zone": "GENERAL",
      "x": 39,
      "y": 66,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e4-G11",
      "eventId": "e4",
      "number": "G-11",
      "zone": "GENERAL",
      "x": 52,
      "y": 66,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e4-G12",
      "eventId": "e4",
      "number": "G-12",
      "zone": "GENERAL",
      "x": 65,
      "y": 66,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e5-G1",
      "eventId": "e5",
      "number": "G-01",
      "zone": "GENERAL",
      "x": 4,
      "y": 22,
      "w": 9,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e5-G2",
      "eventId": "e5",
      "number": "G-02",
      "zone": "GENERAL",
      "x": 16,
      "y": 22,
      "w": 9,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e5-G3",
      "eventId": "e5",
      "number": "G-03",
      "zone": "GENERAL",
      "x": 28,
      "y": 22,
      "w": 9,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e5-G4",
      "eventId": "e5",
      "number": "G-04",
      "zone": "GENERAL",
      "x": 40,
      "y": 22,
      "w": 9,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e5-G5",
      "eventId": "e5",
      "number": "G-05",
      "zone": "GENERAL",
      "x": 52,
      "y": 22,
      "w": 9,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e5-G6",
      "eventId": "e5",
      "number": "G-06",
      "zone": "GENERAL",
      "x": 64,
      "y": 22,
      "w": 9,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": true,
      "memo": "횡단보도 앞 — 이용 불가"
    },
    {
      "id": "e5-G7",
      "eventId": "e5",
      "number": "G-07",
      "zone": "GENERAL",
      "x": 4,
      "y": 66,
      "w": 9,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e5-G8",
      "eventId": "e5",
      "number": "G-08",
      "zone": "GENERAL",
      "x": 16,
      "y": 66,
      "w": 9,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e5-G9",
      "eventId": "e5",
      "number": "G-09",
      "zone": "GENERAL",
      "x": 28,
      "y": 66,
      "w": 9,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e5-G10",
      "eventId": "e5",
      "number": "G-10",
      "zone": "GENERAL",
      "x": 40,
      "y": 66,
      "w": 9,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e5-G11",
      "eventId": "e5",
      "number": "G-11",
      "zone": "GENERAL",
      "x": 52,
      "y": 66,
      "w": 9,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e5-G12",
      "eventId": "e5",
      "number": "G-12",
      "zone": "GENERAL",
      "x": 64,
      "y": 66,
      "w": 9,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": true,
      "memo": "횡단보도 앞 — 이용 불가"
    },
    {
      "id": "e5-F1",
      "eventId": "e5",
      "number": "F-01",
      "zone": "FOOD_TRUCK",
      "x": 81,
      "y": 12,
      "w": 16,
      "h": 14,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e5-F2",
      "eventId": "e5",
      "number": "F-02",
      "zone": "FOOD_TRUCK",
      "x": 81,
      "y": 32,
      "w": 16,
      "h": 14,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e5-F3",
      "eventId": "e5",
      "number": "F-03",
      "zone": "FOOD_TRUCK",
      "x": 81,
      "y": 52,
      "w": 16,
      "h": 14,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e5-F4",
      "eventId": "e5",
      "number": "F-04",
      "zone": "FOOD_TRUCK",
      "x": 81,
      "y": 72,
      "w": 16,
      "h": 14,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false,
      "memo": "골목 진입 — 1톤 이하만 가능"
    },
    {
      "id": "e6-F1",
      "eventId": "e6",
      "number": "F-01",
      "zone": "FOOD_TRUCK",
      "x": 4,
      "y": 8,
      "w": 13,
      "h": 12,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false,
      "memo": "광장 정문, 380V 전기 가능"
    },
    {
      "id": "e6-F2",
      "eventId": "e6",
      "number": "F-02",
      "zone": "FOOD_TRUCK",
      "x": 4,
      "y": 25,
      "w": 13,
      "h": 12,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e6-F3",
      "eventId": "e6",
      "number": "F-03",
      "zone": "FOOD_TRUCK",
      "x": 4,
      "y": 42,
      "w": 13,
      "h": 12,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e6-F4",
      "eventId": "e6",
      "number": "F-04",
      "zone": "FOOD_TRUCK",
      "x": 4,
      "y": 59,
      "w": 13,
      "h": 12,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e6-F5",
      "eventId": "e6",
      "number": "F-05",
      "zone": "FOOD_TRUCK",
      "x": 4,
      "y": 76,
      "w": 13,
      "h": 12,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e6-G1",
      "eventId": "e6",
      "number": "G-01",
      "zone": "GENERAL",
      "x": 26,
      "y": 18,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e6-G2",
      "eventId": "e6",
      "number": "G-02",
      "zone": "GENERAL",
      "x": 39,
      "y": 18,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e6-G3",
      "eventId": "e6",
      "number": "G-03",
      "zone": "GENERAL",
      "x": 52,
      "y": 18,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e6-G4",
      "eventId": "e6",
      "number": "G-04",
      "zone": "GENERAL",
      "x": 65,
      "y": 18,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e6-G5",
      "eventId": "e6",
      "number": "G-05",
      "zone": "GENERAL",
      "x": 26,
      "y": 42,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e6-G6",
      "eventId": "e6",
      "number": "G-06",
      "zone": "GENERAL",
      "x": 39,
      "y": 42,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e6-G7",
      "eventId": "e6",
      "number": "G-07",
      "zone": "GENERAL",
      "x": 52,
      "y": 42,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e6-G8",
      "eventId": "e6",
      "number": "G-08",
      "zone": "GENERAL",
      "x": 65,
      "y": 42,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e6-G9",
      "eventId": "e6",
      "number": "G-09",
      "zone": "GENERAL",
      "x": 26,
      "y": 66,
      "w": 9.5,
      "h": 11,
      "hasPower": true,
      "vehicleAccess": false,
      "blocked": false,
      "memo": "전기 1구(500W)"
    },
    {
      "id": "e6-G10",
      "eventId": "e6",
      "number": "G-10",
      "zone": "GENERAL",
      "x": 39,
      "y": 66,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e6-G11",
      "eventId": "e6",
      "number": "G-11",
      "zone": "GENERAL",
      "x": 52,
      "y": 66,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e6-G12",
      "eventId": "e6",
      "number": "G-12",
      "zone": "GENERAL",
      "x": 65,
      "y": 66,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e7-F1",
      "eventId": "e7",
      "number": "F-01",
      "zone": "FOOD_TRUCK",
      "x": 6,
      "y": 12,
      "w": 11,
      "h": 15,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e7-F2",
      "eventId": "e7",
      "number": "F-02",
      "zone": "FOOD_TRUCK",
      "x": 20.5,
      "y": 12,
      "w": 11,
      "h": 15,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e7-F3",
      "eventId": "e7",
      "number": "F-03",
      "zone": "FOOD_TRUCK",
      "x": 35,
      "y": 12,
      "w": 11,
      "h": 15,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e7-F4",
      "eventId": "e7",
      "number": "F-04",
      "zone": "FOOD_TRUCK",
      "x": 49.5,
      "y": 12,
      "w": 11,
      "h": 15,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e7-F5",
      "eventId": "e7",
      "number": "F-05",
      "zone": "FOOD_TRUCK",
      "x": 64,
      "y": 12,
      "w": 11,
      "h": 15,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e7-F6",
      "eventId": "e7",
      "number": "F-06",
      "zone": "FOOD_TRUCK",
      "x": 78.5,
      "y": 12,
      "w": 11,
      "h": 15,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false,
      "memo": "주차장 연결 — 진입 편함"
    },
    {
      "id": "e7-G1",
      "eventId": "e7",
      "number": "G-01",
      "zone": "GENERAL",
      "x": 10,
      "y": 44,
      "w": 10,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e7-G2",
      "eventId": "e7",
      "number": "G-02",
      "zone": "GENERAL",
      "x": 26,
      "y": 44,
      "w": 10,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e7-G3",
      "eventId": "e7",
      "number": "G-03",
      "zone": "GENERAL",
      "x": 42,
      "y": 44,
      "w": 10,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e7-G4",
      "eventId": "e7",
      "number": "G-04",
      "zone": "GENERAL",
      "x": 58,
      "y": 44,
      "w": 10,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e7-G5",
      "eventId": "e7",
      "number": "G-05",
      "zone": "GENERAL",
      "x": 74,
      "y": 44,
      "w": 10,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": true,
      "memo": "데크 보수 구간 — 이용 불가"
    },
    {
      "id": "e7-G6",
      "eventId": "e7",
      "number": "G-06",
      "zone": "GENERAL",
      "x": 10,
      "y": 60,
      "w": 10,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e7-G7",
      "eventId": "e7",
      "number": "G-07",
      "zone": "GENERAL",
      "x": 26,
      "y": 60,
      "w": 10,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e7-G8",
      "eventId": "e7",
      "number": "G-08",
      "zone": "GENERAL",
      "x": 42,
      "y": 60,
      "w": 10,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e7-G9",
      "eventId": "e7",
      "number": "G-09",
      "zone": "GENERAL",
      "x": 58,
      "y": 60,
      "w": 10,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e7-G10",
      "eventId": "e7",
      "number": "G-10",
      "zone": "GENERAL",
      "x": 74,
      "y": 60,
      "w": 10,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e8-F1",
      "eventId": "e8",
      "number": "F-01",
      "zone": "FOOD_TRUCK",
      "x": 4,
      "y": 8,
      "w": 13,
      "h": 12,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e8-F2",
      "eventId": "e8",
      "number": "F-02",
      "zone": "FOOD_TRUCK",
      "x": 4,
      "y": 25,
      "w": 13,
      "h": 12,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e8-F3",
      "eventId": "e8",
      "number": "F-03",
      "zone": "FOOD_TRUCK",
      "x": 4,
      "y": 42,
      "w": 13,
      "h": 12,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e8-F4",
      "eventId": "e8",
      "number": "F-04",
      "zone": "FOOD_TRUCK",
      "x": 4,
      "y": 59,
      "w": 13,
      "h": 12,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e8-F5",
      "eventId": "e8",
      "number": "F-05",
      "zone": "FOOD_TRUCK",
      "x": 4,
      "y": 76,
      "w": 13,
      "h": 12,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e8-G1",
      "eventId": "e8",
      "number": "G-01",
      "zone": "GENERAL",
      "x": 26,
      "y": 18,
      "w": 9.5,
      "h": 11,
      "hasPower": true,
      "vehicleAccess": false,
      "blocked": false,
      "memo": "전기 1구(500W)"
    },
    {
      "id": "e8-G2",
      "eventId": "e8",
      "number": "G-02",
      "zone": "GENERAL",
      "x": 39,
      "y": 18,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e8-G3",
      "eventId": "e8",
      "number": "G-03",
      "zone": "GENERAL",
      "x": 52,
      "y": 18,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e8-G4",
      "eventId": "e8",
      "number": "G-04",
      "zone": "GENERAL",
      "x": 65,
      "y": 18,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e8-G5",
      "eventId": "e8",
      "number": "G-05",
      "zone": "GENERAL",
      "x": 26,
      "y": 42,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e8-G6",
      "eventId": "e8",
      "number": "G-06",
      "zone": "GENERAL",
      "x": 39,
      "y": 42,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e8-G7",
      "eventId": "e8",
      "number": "G-07",
      "zone": "GENERAL",
      "x": 52,
      "y": 42,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e8-G8",
      "eventId": "e8",
      "number": "G-08",
      "zone": "GENERAL",
      "x": 65,
      "y": 42,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e8-G9",
      "eventId": "e8",
      "number": "G-09",
      "zone": "GENERAL",
      "x": 26,
      "y": 66,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e8-G10",
      "eventId": "e8",
      "number": "G-10",
      "zone": "GENERAL",
      "x": 39,
      "y": 66,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e8-G11",
      "eventId": "e8",
      "number": "G-11",
      "zone": "GENERAL",
      "x": 52,
      "y": 66,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e8-G12",
      "eventId": "e8",
      "number": "G-12",
      "zone": "GENERAL",
      "x": 65,
      "y": 66,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": true,
      "memo": "산책로 동선 확보"
    },
    {
      "id": "e9-G1",
      "eventId": "e9",
      "number": "G-01",
      "zone": "GENERAL",
      "x": 4,
      "y": 22,
      "w": 9,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e9-G2",
      "eventId": "e9",
      "number": "G-02",
      "zone": "GENERAL",
      "x": 16,
      "y": 22,
      "w": 9,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e9-G3",
      "eventId": "e9",
      "number": "G-03",
      "zone": "GENERAL",
      "x": 28,
      "y": 22,
      "w": 9,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e9-G4",
      "eventId": "e9",
      "number": "G-04",
      "zone": "GENERAL",
      "x": 40,
      "y": 22,
      "w": 9,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e9-G5",
      "eventId": "e9",
      "number": "G-05",
      "zone": "GENERAL",
      "x": 52,
      "y": 22,
      "w": 9,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e9-G6",
      "eventId": "e9",
      "number": "G-06",
      "zone": "GENERAL",
      "x": 64,
      "y": 22,
      "w": 9,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e9-G7",
      "eventId": "e9",
      "number": "G-07",
      "zone": "GENERAL",
      "x": 4,
      "y": 66,
      "w": 9,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e9-G8",
      "eventId": "e9",
      "number": "G-08",
      "zone": "GENERAL",
      "x": 16,
      "y": 66,
      "w": 9,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e9-G9",
      "eventId": "e9",
      "number": "G-09",
      "zone": "GENERAL",
      "x": 28,
      "y": 66,
      "w": 9,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e9-G10",
      "eventId": "e9",
      "number": "G-10",
      "zone": "GENERAL",
      "x": 40,
      "y": 66,
      "w": 9,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e9-G11",
      "eventId": "e9",
      "number": "G-11",
      "zone": "GENERAL",
      "x": 52,
      "y": 66,
      "w": 9,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e9-G12",
      "eventId": "e9",
      "number": "G-12",
      "zone": "GENERAL",
      "x": 64,
      "y": 66,
      "w": 9,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e9-F1",
      "eventId": "e9",
      "number": "F-01",
      "zone": "FOOD_TRUCK",
      "x": 81,
      "y": 12,
      "w": 16,
      "h": 14,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false,
      "memo": "부평역 방향 진입"
    },
    {
      "id": "e9-F2",
      "eventId": "e9",
      "number": "F-02",
      "zone": "FOOD_TRUCK",
      "x": 81,
      "y": 32,
      "w": 16,
      "h": 14,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e9-F3",
      "eventId": "e9",
      "number": "F-03",
      "zone": "FOOD_TRUCK",
      "x": 81,
      "y": 52,
      "w": 16,
      "h": 14,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e9-F4",
      "eventId": "e9",
      "number": "F-04",
      "zone": "FOOD_TRUCK",
      "x": 81,
      "y": 72,
      "w": 16,
      "h": 14,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    }
  ],
  "applications": [
    {
      "id": "a1",
      "eventId": "e1",
      "boothId": "e1-F1",
      "sellerId": "s1",
      "categoryId": "c-bunsik",
      "businessName": "민준이네 떡볶이",
      "menus": [
        "국물떡볶이",
        "김말이튀김",
        "어묵꼬치"
      ],
      "vehicleMemo": "12가 3456 / 1톤 트럭, 전기 필요",
      "docs": {
        "businessLicense": true,
        "healthCert": true,
        "insurance": true,
        "vehicleReg": true
      },
      "status": "APPROVED",
      "createdAt": "2026-12-02T09:00:00.000Z",
      "decidedAt": "2026-12-02T15:00:00.000Z",
      "guideAckAt": "2026-12-14T11:00:00.000Z"
    },
    {
      "id": "a2",
      "eventId": "e1",
      "boothId": "e1-F2",
      "sellerId": "s2",
      "categoryId": "c-coffee",
      "businessName": "서연 커피트럭",
      "menus": [
        "아메리카노",
        "뱅쇼",
        "유자차"
      ],
      "vehicleMemo": "34나 5678 / 1톤 트럭, 전기 필요",
      "docs": {
        "businessLicense": true,
        "healthCert": true,
        "insurance": true,
        "vehicleReg": true
      },
      "status": "APPROVED",
      "createdAt": "2026-12-03T09:00:00.000Z",
      "decidedAt": "2026-12-03T15:00:00.000Z",
      "payStatus": "REPORTED",
      "payDepositor": "이서연",
      "payReportedAt": "2026-12-14T03:00:00.000Z"
    },
    {
      "id": "a3",
      "eventId": "e1",
      "boothId": "e1-F4",
      "sellerId": "s9",
      "categoryId": "c-coffee",
      "businessName": "세진 레모네이드",
      "menus": [
        "수제 레모네이드",
        "자몽에이드",
        "핫초코"
      ],
      "vehicleMemo": "22사 3344 / 1톤 트럭, 전기 필요",
      "docs": {
        "businessLicense": true,
        "healthCert": true,
        "insurance": true,
        "vehicleReg": true
      },
      "status": "PENDING",
      "createdAt": "2026-12-14T09:00:00.000Z"
    },
    {
      "id": "a4",
      "eventId": "e1",
      "boothId": "e1-G1",
      "sellerId": "s4",
      "categoryId": "c-craft",
      "businessName": "유나공방",
      "menus": [
        "라탄 소품",
        "마크라메 키링",
        "드림캐처"
      ],
      "docs": {
        "businessLicense": true,
        "healthCert": false,
        "insurance": true,
        "vehicleReg": false
      },
      "status": "APPROVED",
      "createdAt": "2026-12-04T09:00:00.000Z",
      "decidedAt": "2026-12-04T15:00:00.000Z",
      "guideAckAt": "2026-12-14T11:00:00.000Z"
    },
    {
      "id": "a5",
      "eventId": "e1",
      "boothId": "e1-G2",
      "sellerId": "s8",
      "categoryId": "c-craft",
      "businessName": "소희 핸드메이드",
      "menus": [
        "뜨개 인형",
        "손거울",
        "비즈 팔찌"
      ],
      "docs": {
        "businessLicense": true,
        "healthCert": false,
        "insurance": true,
        "vehicleReg": false
      },
      "status": "PENDING",
      "createdAt": "2026-12-15T09:00:00.000Z"
    },
    {
      "id": "a6",
      "eventId": "e1",
      "boothId": "e1-G3",
      "sellerId": "s11",
      "categoryId": "c-fashion",
      "businessName": "바다빛 액세서리",
      "menus": [
        "조개 귀걸이",
        "은반지",
        "헤어핀"
      ],
      "docs": {
        "businessLicense": true,
        "healthCert": false,
        "insurance": true,
        "vehicleReg": false
      },
      "status": "APPROVED",
      "createdAt": "2026-12-05T09:00:00.000Z",
      "decidedAt": "2026-12-05T15:00:00.000Z"
    },
    {
      "id": "a7",
      "eventId": "e1",
      "boothId": "e1-G5",
      "sellerId": "s10",
      "categoryId": "c-craft",
      "businessName": "노을 캔들",
      "menus": [
        "소이 캔들",
        "디퓨저",
        "석고 방향제"
      ],
      "docs": {
        "businessLicense": true,
        "healthCert": false,
        "insurance": true,
        "vehicleReg": false
      },
      "status": "APPROVED",
      "createdAt": "2026-12-06T09:00:00.000Z",
      "decidedAt": "2026-12-06T15:00:00.000Z"
    },
    {
      "id": "a8",
      "eventId": "e2",
      "boothId": "e2-F1",
      "sellerId": "s3",
      "categoryId": "c-skewer",
      "businessName": "불꽃 닭꼬치",
      "menus": [
        "소금 닭꼬치",
        "양념 닭꼬치",
        "감자튀김"
      ],
      "vehicleMemo": "56다 7890 / 1톤 트럭, 전기 필요",
      "docs": {
        "businessLicense": true,
        "healthCert": true,
        "insurance": true,
        "vehicleReg": true
      },
      "status": "PENDING",
      "createdAt": "2026-12-13T09:00:00.000Z"
    },
    {
      "id": "a9",
      "eventId": "e2",
      "boothId": "e2-F2",
      "sellerId": "s12",
      "categoryId": "c-bunsik",
      "businessName": "산타 어묵",
      "menus": [
        "부산어묵",
        "떡꼬치",
        "핫바"
      ],
      "vehicleMemo": "33아 4455 / 1톤 트럭, 전기 필요",
      "docs": {
        "businessLicense": true,
        "healthCert": true,
        "insurance": true,
        "vehicleReg": true
      },
      "status": "APPROVED",
      "createdAt": "2026-12-05T09:00:00.000Z",
      "decidedAt": "2026-12-05T15:00:00.000Z",
      "guideAckAt": "2026-12-14T11:00:00.000Z",
      "payStatus": "REPORTED",
      "payDepositor": "임하준",
      "payReportedAt": "2026-12-14T03:00:00.000Z"
    },
    {
      "id": "a10",
      "eventId": "e2",
      "boothId": "e2-G1",
      "sellerId": "s13",
      "categoryId": "c-craft",
      "businessName": "트리 오너먼트 공방",
      "menus": [
        "트리 오너먼트",
        "리스",
        "크리스마스 카드"
      ],
      "docs": {
        "businessLicense": true,
        "healthCert": false,
        "insurance": true,
        "vehicleReg": false
      },
      "status": "APPROVED",
      "createdAt": "2026-12-06T09:00:00.000Z",
      "decidedAt": "2026-12-06T15:00:00.000Z"
    },
    {
      "id": "a11",
      "eventId": "e2",
      "boothId": "e2-G2",
      "sellerId": "s14",
      "categoryId": "c-fashion",
      "businessName": "겨울 니트샵",
      "menus": [
        "니트 목도리",
        "털모자",
        "장갑"
      ],
      "docs": {
        "businessLicense": true,
        "healthCert": false,
        "insurance": true,
        "vehicleReg": false
      },
      "status": "PENDING",
      "createdAt": "2026-12-15T09:00:00.000Z"
    },
    {
      "id": "a12",
      "eventId": "e2",
      "boothId": "e2-G4",
      "sellerId": "s8",
      "categoryId": "c-craft",
      "businessName": "소희 핸드메이드",
      "menus": [
        "뜨개 인형"
      ],
      "docs": {
        "businessLicense": true,
        "healthCert": false,
        "insurance": true,
        "vehicleReg": false
      },
      "status": "REJECTED",
      "createdAt": "2026-12-08T09:00:00.000Z",
      "decidedAt": "2026-12-08T15:00:00.000Z",
      "rejectReason": "판매 품목 사진 미제출 및 동일 품목 셀러 다수. 다른 지점 행사 신청을 권장드립니다."
    },
    {
      "id": "a13",
      "eventId": "e3",
      "boothId": "e3-F1",
      "sellerId": "s1",
      "categoryId": "c-bunsik",
      "businessName": "민준이네 떡볶이",
      "menus": [
        "국물떡볶이",
        "순대",
        "튀김"
      ],
      "vehicleMemo": "12가 3456 / 1톤 트럭, 전기 필요",
      "docs": {
        "businessLicense": true,
        "healthCert": true,
        "insurance": true,
        "vehicleReg": true
      },
      "status": "APPROVED",
      "createdAt": "2026-12-07T09:00:00.000Z",
      "decidedAt": "2026-12-07T15:00:00.000Z",
      "guideAckAt": "2026-12-14T11:00:00.000Z",
      "payStatus": "REPORTED",
      "payDepositor": "김민준",
      "payReportedAt": "2026-12-14T03:00:00.000Z"
    },
    {
      "id": "a14",
      "eventId": "e3",
      "boothId": "e3-F2",
      "sellerId": "s2",
      "categoryId": "c-coffee",
      "businessName": "서연 커피트럭",
      "menus": [
        "아메리카노",
        "카페라떼",
        "자몽티"
      ],
      "vehicleMemo": "34나 5678 / 1톤 트럭, 전기 필요",
      "docs": {
        "businessLicense": true,
        "healthCert": true,
        "insurance": true,
        "vehicleReg": true
      },
      "status": "PENDING",
      "createdAt": "2026-12-12T09:00:00.000Z"
    },
    {
      "id": "a15",
      "eventId": "e3",
      "boothId": "e3-G1",
      "sellerId": "s15",
      "categoryId": "c-farm",
      "businessName": "햇살농장",
      "menus": [
        "유기농 사과",
        "수제 잼",
        "쌀 조청"
      ],
      "docs": {
        "businessLicense": true,
        "healthCert": false,
        "insurance": true,
        "vehicleReg": false
      },
      "status": "APPROVED",
      "createdAt": "2026-12-08T09:00:00.000Z",
      "decidedAt": "2026-12-08T15:00:00.000Z"
    },
    {
      "id": "a16",
      "eventId": "e3",
      "boothId": "e3-G3",
      "sellerId": "s4",
      "categoryId": "c-craft",
      "businessName": "유나공방",
      "menus": [
        "라탄 바구니",
        "마크라메",
        "코스터"
      ],
      "docs": {
        "businessLicense": true,
        "healthCert": false,
        "insurance": true,
        "vehicleReg": false
      },
      "status": "PENDING",
      "createdAt": "2026-12-14T09:00:00.000Z"
    },
    {
      "id": "a17",
      "eventId": "e4",
      "boothId": "e4-F1",
      "sellerId": "s16",
      "categoryId": "c-meal",
      "businessName": "한입 수제버거",
      "menus": [
        "치즈버거",
        "베이컨버거",
        "감자튀김"
      ],
      "vehicleMemo": "45자 6677 / 1톤 트럭, 전기 필요",
      "docs": {
        "businessLicense": true,
        "healthCert": true,
        "insurance": true,
        "vehicleReg": true
      },
      "status": "APPROVED",
      "createdAt": "2026-12-06T09:00:00.000Z",
      "decidedAt": "2026-12-06T15:00:00.000Z",
      "guideAckAt": "2026-12-14T11:00:00.000Z"
    },
    {
      "id": "a18",
      "eventId": "e4",
      "boothId": "e4-F2",
      "sellerId": "s18",
      "categoryId": "c-coffee",
      "businessName": "숲길 드립커피",
      "menus": [
        "핸드드립",
        "카페라떼",
        "밀크티"
      ],
      "vehicleMemo": "89카 1122 / 1톤 트럭, 전기 필요",
      "docs": {
        "businessLicense": true,
        "healthCert": true,
        "insurance": true,
        "vehicleReg": true
      },
      "status": "APPROVED",
      "createdAt": "2026-12-07T09:00:00.000Z",
      "decidedAt": "2026-12-07T15:00:00.000Z",
      "guideAckAt": "2026-12-14T11:00:00.000Z"
    },
    {
      "id": "a19",
      "eventId": "e4",
      "boothId": "e4-F3",
      "sellerId": "s22",
      "categoryId": "c-coffee",
      "businessName": "바리스타 트럭 온",
      "menus": [
        "아메리카노",
        "바닐라라떼",
        "핫초코"
      ],
      "vehicleMemo": "12타 3344 / 1톤 트럭, 전기 필요",
      "docs": {
        "businessLicense": true,
        "healthCert": true,
        "insurance": true,
        "vehicleReg": true
      },
      "status": "PENDING",
      "createdAt": "2026-12-15T09:00:00.000Z"
    },
    {
      "id": "a20",
      "eventId": "e4",
      "boothId": "e4-G1",
      "sellerId": "s20",
      "categoryId": "c-craft",
      "businessName": "흙손 도자기공방",
      "menus": [
        "머그컵",
        "접시",
        "수저받침"
      ],
      "docs": {
        "businessLicense": true,
        "healthCert": false,
        "insurance": true,
        "vehicleReg": false
      },
      "status": "APPROVED",
      "createdAt": "2026-12-08T09:00:00.000Z",
      "decidedAt": "2026-12-08T15:00:00.000Z"
    },
    {
      "id": "a21",
      "eventId": "e4",
      "boothId": "e4-G2",
      "sellerId": "s21",
      "categoryId": "c-kids",
      "businessName": "꼬마 과학놀이",
      "menus": [
        "슬라임 만들기",
        "만화경 만들기"
      ],
      "docs": {
        "businessLicense": true,
        "healthCert": false,
        "insurance": true,
        "vehicleReg": false
      },
      "status": "PENDING",
      "createdAt": "2026-12-14T09:00:00.000Z"
    },
    {
      "id": "a22",
      "eventId": "e4",
      "boothId": "e4-G5",
      "sellerId": "s19",
      "categoryId": "c-fashion",
      "businessName": "골목 빈티지",
      "menus": [
        "빈티지 셔츠",
        "가죽 벨트",
        "스카프"
      ],
      "docs": {
        "businessLicense": true,
        "healthCert": false,
        "insurance": true,
        "vehicleReg": false
      },
      "status": "APPROVED",
      "createdAt": "2026-12-09T09:00:00.000Z",
      "decidedAt": "2026-12-09T15:00:00.000Z"
    },
    {
      "id": "a23",
      "eventId": "e5",
      "boothId": "e5-F1",
      "sellerId": "s17",
      "categoryId": "c-dessert",
      "businessName": "구름 크로플",
      "menus": [
        "크로플",
        "아이스크림 크로플",
        "뱅쇼"
      ],
      "vehicleMemo": "67차 8899 / 1톤 트럭, 전기 필요",
      "docs": {
        "businessLicense": true,
        "healthCert": true,
        "insurance": true,
        "vehicleReg": true
      },
      "status": "APPROVED",
      "createdAt": "2026-12-08T09:00:00.000Z",
      "decidedAt": "2026-12-08T15:00:00.000Z"
    },
    {
      "id": "a24",
      "eventId": "e5",
      "boothId": "e5-F2",
      "sellerId": "s16",
      "categoryId": "c-meal",
      "businessName": "한입 수제버거",
      "menus": [
        "치즈버거",
        "감자튀김"
      ],
      "vehicleMemo": "45자 6677 / 1톤 트럭, 전기 필요",
      "docs": {
        "businessLicense": true,
        "healthCert": true,
        "insurance": true,
        "vehicleReg": true
      },
      "status": "PENDING",
      "createdAt": "2026-12-15T09:00:00.000Z"
    },
    {
      "id": "a25",
      "eventId": "e5",
      "boothId": "e5-G1",
      "sellerId": "s19",
      "categoryId": "c-fashion",
      "businessName": "골목 빈티지",
      "menus": [
        "빈티지 니트",
        "모자",
        "에코백"
      ],
      "docs": {
        "businessLicense": true,
        "healthCert": false,
        "insurance": true,
        "vehicleReg": false
      },
      "status": "APPROVED",
      "createdAt": "2026-12-09T09:00:00.000Z",
      "decidedAt": "2026-12-09T15:00:00.000Z"
    },
    {
      "id": "a26",
      "eventId": "e5",
      "boothId": "e5-G2",
      "sellerId": "s20",
      "categoryId": "c-craft",
      "businessName": "흙손 도자기공방",
      "menus": [
        "머그컵",
        "화병"
      ],
      "docs": {
        "businessLicense": true,
        "healthCert": false,
        "insurance": true,
        "vehicleReg": false
      },
      "status": "PENDING",
      "createdAt": "2026-12-13T09:00:00.000Z"
    },
    {
      "id": "a27",
      "eventId": "e5",
      "boothId": "e5-G3",
      "sellerId": "s10",
      "categoryId": "c-craft",
      "businessName": "노을 캔들",
      "menus": [
        "소이 캔들",
        "디퓨저"
      ],
      "docs": {
        "businessLicense": true,
        "healthCert": false,
        "insurance": true,
        "vehicleReg": false
      },
      "status": "REJECTED",
      "createdAt": "2026-12-10T09:00:00.000Z",
      "decidedAt": "2026-12-10T15:00:00.000Z",
      "rejectReason": "골목 구간 화기·향 제품 판매 제한. 월미도·송도 행사 신청을 권장드립니다."
    },
    {
      "id": "a28",
      "eventId": "e6",
      "boothId": "e6-F1",
      "sellerId": "s12",
      "categoryId": "c-bunsik",
      "businessName": "산타 어묵",
      "menus": [
        "부산어묵",
        "떡볶이",
        "핫바"
      ],
      "vehicleMemo": "33아 4455 / 1톤 트럭, 전기 필요",
      "docs": {
        "businessLicense": true,
        "healthCert": true,
        "insurance": true,
        "vehicleReg": true
      },
      "status": "APPROVED",
      "createdAt": "2026-12-09T09:00:00.000Z",
      "decidedAt": "2026-12-09T15:00:00.000Z"
    },
    {
      "id": "a29",
      "eventId": "e6",
      "boothId": "e6-F2",
      "sellerId": "s17",
      "categoryId": "c-dessert",
      "businessName": "구름 크로플",
      "menus": [
        "크로플",
        "붕어빵"
      ],
      "vehicleMemo": "67차 8899 / 1톤 트럭, 전기 필요",
      "docs": {
        "businessLicense": true,
        "healthCert": true,
        "insurance": true,
        "vehicleReg": true
      },
      "status": "PENDING",
      "createdAt": "2026-12-14T09:00:00.000Z"
    },
    {
      "id": "a30",
      "eventId": "e6",
      "boothId": "e6-F3",
      "sellerId": "s22",
      "categoryId": "c-coffee",
      "businessName": "바리스타 트럭 온",
      "menus": [
        "아메리카노",
        "유자차",
        "핫초코"
      ],
      "vehicleMemo": "12타 3344 / 1톤 트럭, 전기 필요",
      "docs": {
        "businessLicense": true,
        "healthCert": true,
        "insurance": true,
        "vehicleReg": true
      },
      "status": "APPROVED",
      "createdAt": "2026-12-10T09:00:00.000Z",
      "decidedAt": "2026-12-10T15:00:00.000Z"
    },
    {
      "id": "a31",
      "eventId": "e6",
      "boothId": "e6-G1",
      "sellerId": "s21",
      "categoryId": "c-kids",
      "businessName": "꼬마 과학놀이",
      "menus": [
        "슬라임 만들기",
        "에어로켓 만들기"
      ],
      "docs": {
        "businessLicense": true,
        "healthCert": false,
        "insurance": true,
        "vehicleReg": false
      },
      "status": "APPROVED",
      "createdAt": "2026-12-10T09:00:00.000Z",
      "decidedAt": "2026-12-10T15:00:00.000Z"
    },
    {
      "id": "a32",
      "eventId": "e6",
      "boothId": "e6-G2",
      "sellerId": "s13",
      "categoryId": "c-craft",
      "businessName": "트리 오너먼트 공방",
      "menus": [
        "새해 오너먼트",
        "복주머니 키링"
      ],
      "docs": {
        "businessLicense": true,
        "healthCert": false,
        "insurance": true,
        "vehicleReg": false
      },
      "status": "PENDING",
      "createdAt": "2026-12-15T09:00:00.000Z"
    },
    {
      "id": "a33",
      "eventId": "e7",
      "boothId": "e7-F1",
      "sellerId": "s18",
      "categoryId": "c-coffee",
      "businessName": "숲길 드립커피",
      "menus": [
        "핸드드립",
        "콜드브루",
        "밀크티"
      ],
      "vehicleMemo": "89카 1122 / 1톤 트럭, 전기 필요",
      "docs": {
        "businessLicense": true,
        "healthCert": true,
        "insurance": true,
        "vehicleReg": true
      },
      "status": "APPROVED",
      "createdAt": "2026-12-11T09:00:00.000Z",
      "decidedAt": "2026-12-11T15:00:00.000Z",
      "withdrawReason": "차량 정비가 길어져 이 날은 참가가 어렵습니다. 죄송합니다.",
      "withdrawRequestedAt": "2026-12-15T09:30:00.000Z"
    },
    {
      "id": "a34",
      "eventId": "e7",
      "boothId": "e7-F2",
      "sellerId": "s16",
      "categoryId": "c-meal",
      "businessName": "한입 수제버거",
      "menus": [
        "치즈버거",
        "치킨버거",
        "감자튀김"
      ],
      "vehicleMemo": "45자 6677 / 1톤 트럭, 전기 필요",
      "docs": {
        "businessLicense": true,
        "healthCert": true,
        "insurance": true,
        "vehicleReg": true
      },
      "status": "APPROVED",
      "createdAt": "2026-12-11T09:00:00.000Z",
      "decidedAt": "2026-12-11T15:00:00.000Z"
    },
    {
      "id": "a35",
      "eventId": "e7",
      "boothId": "e7-G1",
      "sellerId": "s14",
      "categoryId": "c-fashion",
      "businessName": "겨울 니트샵",
      "menus": [
        "니트 목도리",
        "털모자"
      ],
      "docs": {
        "businessLicense": true,
        "healthCert": false,
        "insurance": true,
        "vehicleReg": false
      },
      "status": "PENDING",
      "createdAt": "2026-12-15T09:00:00.000Z"
    },
    {
      "id": "a36",
      "eventId": "e7",
      "boothId": "e7-G2",
      "sellerId": "s20",
      "categoryId": "c-craft",
      "businessName": "흙손 도자기공방",
      "menus": [
        "머그컵",
        "접시",
        "화병"
      ],
      "docs": {
        "businessLicense": true,
        "healthCert": false,
        "insurance": true,
        "vehicleReg": false
      },
      "status": "APPROVED",
      "createdAt": "2026-12-12T09:00:00.000Z",
      "decidedAt": "2026-12-12T15:00:00.000Z"
    },
    {
      "id": "a37",
      "eventId": "e8",
      "boothId": "e8-F1",
      "sellerId": "s22",
      "categoryId": "c-coffee",
      "businessName": "바리스타 트럭 온",
      "menus": [
        "아메리카노",
        "카페라떼"
      ],
      "vehicleMemo": "12타 3344 / 1톤 트럭, 전기 필요",
      "docs": {
        "businessLicense": true,
        "healthCert": true,
        "insurance": true,
        "vehicleReg": true
      },
      "status": "APPROVED",
      "createdAt": "2026-12-12T09:00:00.000Z",
      "decidedAt": "2026-12-12T15:00:00.000Z"
    },
    {
      "id": "a38",
      "eventId": "e8",
      "boothId": "e8-G2",
      "sellerId": "s15",
      "categoryId": "c-farm",
      "businessName": "햇살농장",
      "menus": [
        "유기농 사과",
        "수제 잼",
        "들기름"
      ],
      "docs": {
        "businessLicense": true,
        "healthCert": false,
        "insurance": true,
        "vehicleReg": false
      },
      "status": "PENDING",
      "createdAt": "2026-12-15T09:00:00.000Z"
    },
    {
      "id": "a39",
      "eventId": "e9",
      "boothId": "e9-F1",
      "sellerId": "s1",
      "categoryId": "c-bunsik",
      "businessName": "민준이네 떡볶이",
      "menus": [
        "국물떡볶이",
        "어묵"
      ],
      "vehicleMemo": "12가 3456 / 1톤 트럭, 전기 필요",
      "docs": {
        "businessLicense": true,
        "healthCert": true,
        "insurance": true,
        "vehicleReg": true
      },
      "status": "APPROVED",
      "createdAt": "2026-11-28T09:00:00.000Z",
      "decidedAt": "2026-11-28T15:00:00.000Z",
      "guideAckAt": "2026-12-12T10:00:00.000Z",
      "attendance": "CHECKED_IN",
      "checkedInAt": "2026-12-16T12:40:00.000Z",
      "payStatus": "CONFIRMED",
      "payDepositor": "김민준",
      "payReportedAt": "2026-12-14T03:00:00.000Z",
      "payConfirmedAt": "2026-12-14T08:00:00.000Z"
    },
    {
      "id": "a40",
      "eventId": "e9",
      "boothId": "e9-F2",
      "sellerId": "s9",
      "categoryId": "c-coffee",
      "businessName": "세진 레모네이드",
      "menus": [
        "레모네이드",
        "핫초코"
      ],
      "vehicleMemo": "22사 3344 / 1톤 트럭, 전기 필요",
      "docs": {
        "businessLicense": true,
        "healthCert": true,
        "insurance": true,
        "vehicleReg": true
      },
      "status": "APPROVED",
      "createdAt": "2026-11-29T09:00:00.000Z",
      "decidedAt": "2026-11-29T15:00:00.000Z"
    },
    {
      "id": "a41",
      "eventId": "e9",
      "boothId": "e9-G1",
      "sellerId": "s4",
      "categoryId": "c-craft",
      "businessName": "유나공방",
      "menus": [
        "라탄 소품",
        "키링"
      ],
      "docs": {
        "businessLicense": true,
        "healthCert": false,
        "insurance": true,
        "vehicleReg": false
      },
      "status": "APPROVED",
      "createdAt": "2026-11-29T09:00:00.000Z",
      "decidedAt": "2026-11-29T15:00:00.000Z",
      "guideAckAt": "2026-12-13T10:00:00.000Z",
      "attendance": "CHECKED_IN",
      "checkedInAt": "2026-12-16T12:55:00.000Z",
      "payStatus": "CONFIRMED",
      "payDepositor": "최유나",
      "payReportedAt": "2026-12-14T03:00:00.000Z",
      "payConfirmedAt": "2026-12-14T08:00:00.000Z"
    },
    {
      "id": "a42",
      "eventId": "e9",
      "boothId": "e9-G2",
      "sellerId": "s11",
      "categoryId": "c-fashion",
      "businessName": "바다빛 액세서리",
      "menus": [
        "은반지",
        "헤어핀"
      ],
      "docs": {
        "businessLicense": true,
        "healthCert": false,
        "insurance": true,
        "vehicleReg": false
      },
      "status": "APPROVED",
      "createdAt": "2026-11-30T09:00:00.000Z",
      "decidedAt": "2026-11-30T15:00:00.000Z",
      "guideAckAt": "2026-12-14T10:00:00.000Z"
    },
    {
      "id": "a43",
      "eventId": "e9",
      "boothId": "e9-G3",
      "sellerId": "s15",
      "categoryId": "c-farm",
      "businessName": "햇살농장",
      "menus": [
        "유기농 사과",
        "쌀 조청"
      ],
      "docs": {
        "businessLicense": true,
        "healthCert": false,
        "insurance": true,
        "vehicleReg": false
      },
      "status": "APPROVED",
      "createdAt": "2026-11-30T09:00:00.000Z",
      "decidedAt": "2026-11-30T15:00:00.000Z",
      "attendance": "CHECKED_IN",
      "checkedInAt": "2026-12-16T13:05:00.000Z"
    }
  ],
  "sellers": [
    {
      "id": "s1",
      "ownerName": "김민준",
      "businessName": "민준이네 떡볶이",
      "businessNumber": "123-45-10001",
      "phone": "010-1037-2113",
      "defaultCategoryId": "c-bunsik",
      "penalty": {
        "warningCount": 0,
        "noShowCount": 0,
        "restricted": false,
        "history": []
      },
      "createdAt": "2026-10-01T00:00:00.000Z",
      "vehicleNo": "12가 3456",
      "interestRegions": [
        "인천",
        "경기"
      ]
    },
    {
      "id": "s2",
      "ownerName": "이서연",
      "businessName": "서연 커피트럭",
      "businessNumber": "123-45-10002",
      "phone": "010-1074-2226",
      "defaultCategoryId": "c-coffee",
      "penalty": {
        "warningCount": 0,
        "noShowCount": 0,
        "restricted": false,
        "history": []
      },
      "createdAt": "2026-10-01T00:00:00.000Z",
      "vehicleNo": "34나 5678"
    },
    {
      "id": "s3",
      "ownerName": "박지훈",
      "businessName": "불꽃 닭꼬치",
      "businessNumber": "123-45-10003",
      "phone": "010-1111-2339",
      "defaultCategoryId": "c-skewer",
      "penalty": {
        "warningCount": 0,
        "noShowCount": 0,
        "restricted": false,
        "history": []
      },
      "createdAt": "2026-10-01T00:00:00.000Z",
      "vehicleNo": "56다 7890",
      "interestRegions": [
        "인천"
      ]
    },
    {
      "id": "s4",
      "ownerName": "최유나",
      "businessName": "유나공방",
      "businessNumber": "123-45-10004",
      "phone": "010-1148-2452",
      "defaultCategoryId": "c-craft",
      "penalty": {
        "warningCount": 0,
        "noShowCount": 0,
        "restricted": false,
        "history": []
      },
      "createdAt": "2026-10-01T00:00:00.000Z"
    },
    {
      "id": "s5",
      "ownerName": "정하늘",
      "businessName": "하늘 츄러스",
      "businessNumber": "123-45-10005",
      "phone": "010-1185-2565",
      "defaultCategoryId": "c-dessert",
      "penalty": {
        "warningCount": 0,
        "noShowCount": 0,
        "restricted": false,
        "history": []
      },
      "createdAt": "2026-10-01T00:00:00.000Z",
      "vehicleNo": "78라 1234",
      "interestRegions": [
        "인천",
        "서울"
      ]
    },
    {
      "id": "s6",
      "ownerName": "강도윤",
      "businessName": "도윤 분식트럭",
      "businessNumber": "123-45-10006",
      "phone": "010-1222-2678",
      "defaultCategoryId": "c-bunsik",
      "penalty": {
        "warningCount": 1,
        "noShowCount": 0,
        "restricted": false,
        "history": [
          {
            "id": "p1",
            "type": "WARNING",
            "date": "2026-11-08",
            "memo": "철수 시간 미준수(30분 초과)"
          }
        ]
      },
      "createdAt": "2026-10-01T00:00:00.000Z",
      "vehicleNo": "90마 4321"
    },
    {
      "id": "s7",
      "ownerName": "윤재석",
      "businessName": "재석 커피",
      "businessNumber": "123-45-10007",
      "phone": "010-1259-2791",
      "defaultCategoryId": "c-coffee",
      "penalty": {
        "warningCount": 1,
        "noShowCount": 2,
        "restricted": true,
        "restrictedUntil": "2027-02-28",
        "history": [
          {
            "id": "p5",
            "type": "RESTRICT",
            "date": "2026-11-23",
            "memo": "노쇼 2회 — 3개월 입점 제한"
          },
          {
            "id": "p4",
            "type": "NO_SHOW",
            "date": "2026-11-22",
            "memo": "청라 호수공원 마켓 무단 불참"
          },
          {
            "id": "p3",
            "type": "WARNING",
            "date": "2026-11-01",
            "memo": "당일 오전 취소 통보"
          },
          {
            "id": "p2",
            "type": "NO_SHOW",
            "date": "2026-10-18",
            "memo": "부평 가을장터 무단 불참"
          }
        ]
      },
      "createdAt": "2026-10-01T00:00:00.000Z",
      "vehicleNo": "11바 2233"
    },
    {
      "id": "s8",
      "ownerName": "한소희",
      "businessName": "소희 핸드메이드",
      "businessNumber": "123-45-10008",
      "phone": "010-1296-2904",
      "defaultCategoryId": "c-craft",
      "penalty": {
        "warningCount": 0,
        "noShowCount": 0,
        "restricted": false,
        "history": []
      },
      "createdAt": "2026-10-01T00:00:00.000Z"
    },
    {
      "id": "s9",
      "ownerName": "오세진",
      "businessName": "세진 레모네이드",
      "businessNumber": "123-45-10009",
      "phone": "010-1333-3017",
      "defaultCategoryId": "c-coffee",
      "penalty": {
        "warningCount": 0,
        "noShowCount": 0,
        "restricted": false,
        "history": []
      },
      "createdAt": "2026-10-01T00:00:00.000Z",
      "vehicleNo": "22사 3344"
    },
    {
      "id": "s10",
      "ownerName": "서지아",
      "businessName": "노을 캔들",
      "businessNumber": "123-45-10010",
      "phone": "010-1370-3130",
      "defaultCategoryId": "c-craft",
      "penalty": {
        "warningCount": 0,
        "noShowCount": 0,
        "restricted": false,
        "history": []
      },
      "createdAt": "2026-10-01T00:00:00.000Z"
    },
    {
      "id": "s11",
      "ownerName": "문태오",
      "businessName": "바다빛 액세서리",
      "businessNumber": "123-45-10011",
      "phone": "010-1407-3243",
      "defaultCategoryId": "c-fashion",
      "penalty": {
        "warningCount": 0,
        "noShowCount": 0,
        "restricted": false,
        "history": []
      },
      "createdAt": "2026-10-01T00:00:00.000Z"
    },
    {
      "id": "s12",
      "ownerName": "임하준",
      "businessName": "산타 어묵",
      "businessNumber": "123-45-10012",
      "phone": "010-1444-3356",
      "defaultCategoryId": "c-bunsik",
      "penalty": {
        "warningCount": 0,
        "noShowCount": 0,
        "restricted": false,
        "history": []
      },
      "createdAt": "2026-10-01T00:00:00.000Z",
      "vehicleNo": "33아 4455"
    },
    {
      "id": "s13",
      "ownerName": "배수아",
      "businessName": "트리 오너먼트 공방",
      "businessNumber": "123-45-10013",
      "phone": "010-1481-3469",
      "defaultCategoryId": "c-craft",
      "penalty": {
        "warningCount": 0,
        "noShowCount": 0,
        "restricted": false,
        "history": []
      },
      "createdAt": "2026-10-01T00:00:00.000Z"
    },
    {
      "id": "s14",
      "ownerName": "신우진",
      "businessName": "겨울 니트샵",
      "businessNumber": "123-45-10014",
      "phone": "010-1518-3582",
      "defaultCategoryId": "c-fashion",
      "penalty": {
        "warningCount": 0,
        "noShowCount": 0,
        "restricted": false,
        "history": []
      },
      "createdAt": "2026-10-01T00:00:00.000Z"
    },
    {
      "id": "s15",
      "ownerName": "조은비",
      "businessName": "햇살농장",
      "businessNumber": "123-45-10015",
      "phone": "010-1555-3695",
      "defaultCategoryId": "c-farm",
      "penalty": {
        "warningCount": 0,
        "noShowCount": 0,
        "restricted": false,
        "history": []
      },
      "createdAt": "2026-10-01T00:00:00.000Z",
      "interestRegions": [
        "경기"
      ]
    },
    {
      "id": "s16",
      "ownerName": "권도현",
      "businessName": "한입 수제버거",
      "businessNumber": "123-45-10016",
      "phone": "010-1592-3808",
      "defaultCategoryId": "c-meal",
      "penalty": {
        "warningCount": 0,
        "noShowCount": 0,
        "restricted": false,
        "history": []
      },
      "createdAt": "2026-10-01T00:00:00.000Z",
      "vehicleNo": "45자 6677",
      "interestRegions": [
        "서울"
      ]
    },
    {
      "id": "s17",
      "ownerName": "남궁별",
      "businessName": "구름 크로플",
      "businessNumber": "123-45-10017",
      "phone": "010-1629-3921",
      "defaultCategoryId": "c-dessert",
      "penalty": {
        "warningCount": 0,
        "noShowCount": 0,
        "restricted": false,
        "history": []
      },
      "createdAt": "2026-10-01T00:00:00.000Z",
      "vehicleNo": "67차 8899",
      "interestRegions": [
        "서울"
      ]
    },
    {
      "id": "s18",
      "ownerName": "황민서",
      "businessName": "숲길 드립커피",
      "businessNumber": "123-45-10018",
      "phone": "010-1666-4034",
      "defaultCategoryId": "c-coffee",
      "penalty": {
        "warningCount": 0,
        "noShowCount": 0,
        "restricted": false,
        "history": []
      },
      "createdAt": "2026-10-01T00:00:00.000Z",
      "vehicleNo": "89카 1122",
      "interestRegions": [
        "서울"
      ]
    },
    {
      "id": "s19",
      "ownerName": "유채원",
      "businessName": "골목 빈티지",
      "businessNumber": "123-45-10019",
      "phone": "010-1703-4147",
      "defaultCategoryId": "c-fashion",
      "penalty": {
        "warningCount": 0,
        "noShowCount": 0,
        "restricted": false,
        "history": []
      },
      "createdAt": "2026-10-01T00:00:00.000Z",
      "interestRegions": [
        "서울"
      ]
    },
    {
      "id": "s20",
      "ownerName": "장서윤",
      "businessName": "흙손 도자기공방",
      "businessNumber": "123-45-10020",
      "phone": "010-1740-4260",
      "defaultCategoryId": "c-craft",
      "penalty": {
        "warningCount": 0,
        "noShowCount": 0,
        "restricted": false,
        "history": []
      },
      "createdAt": "2026-10-01T00:00:00.000Z",
      "interestRegions": [
        "서울"
      ]
    },
    {
      "id": "s21",
      "ownerName": "송지호",
      "businessName": "꼬마 과학놀이",
      "businessNumber": "123-45-10021",
      "phone": "010-1777-4373",
      "defaultCategoryId": "c-kids",
      "penalty": {
        "warningCount": 0,
        "noShowCount": 0,
        "restricted": false,
        "history": []
      },
      "createdAt": "2026-10-01T00:00:00.000Z",
      "interestRegions": [
        "서울"
      ]
    },
    {
      "id": "s22",
      "ownerName": "백승우",
      "businessName": "바리스타 트럭 온",
      "businessNumber": "123-45-10022",
      "phone": "010-1814-4486",
      "defaultCategoryId": "c-coffee",
      "penalty": {
        "warningCount": 0,
        "noShowCount": 0,
        "restricted": false,
        "history": []
      },
      "createdAt": "2026-10-01T00:00:00.000Z",
      "vehicleNo": "12타 3344",
      "interestRegions": [
        "서울"
      ]
    },
    {
      "id": "s23",
      "ownerName": "테스트",
      "businessName": "마켓메이트 테스트 트럭",
      "businessNumber": "999-88-77777",
      "phone": "010-1111-2222",
      "defaultCategoryId": "c-meal",
      "penalty": {
        "warningCount": 0,
        "noShowCount": 0,
        "restricted": false,
        "history": []
      },
      "createdAt": "2026-10-01T00:00:00.000Z",
      "vehicleNo": "11테 2222"
    }
  ],
  "waitlist": [
    {
      "id": "w1",
      "eventId": "e1",
      "categoryId": "c-bunsik",
      "sellerId": "s6",
      "createdAt": "2026-12-10T10:00:00.000Z"
    },
    {
      "id": "w2",
      "eventId": "e4",
      "categoryId": "c-coffee",
      "sellerId": "s9",
      "createdAt": "2026-12-15T10:00:00.000Z"
    },
    {
      "id": "w3",
      "eventId": "e4",
      "categoryId": "c-meal",
      "sellerId": "s3",
      "createdAt": "2026-12-15T11:00:00.000Z"
    }
  ],
  "notices": [
    {
      "id": "n1",
      "title": "마켓메이트 이용 안내 — 1인 1일 1행사",
      "body": "같은 날짜에는 한 행사에만 신청할 수 있어요 (사업자번호 기준).\n\n- 업종 정원이 차면 자동 마감되며, 마감 업종은 '대기 등록'을 해 두면 자리가 났을 때 순번대로 알려 드려요.\n- 입점이 확정되면 '내 신청'에서 행사 안내문을 꼭 확인해 주세요.\n- 무단 불참(노쇼) 2회 누적 시 90일간 입점이 제한됩니다.",
      "scope": "ALL",
      "audience": "ALL",
      "pinned": true,
      "urgent": false,
      "createdAt": "2026-12-01T09:00:00.000Z",
      "author": "본사 관리자"
    },
    {
      "id": "n2",
      "title": "서울 지역 겨울 행사 전기 사용 안내",
      "body": "서울숲·올림픽공원·연남동 행사는 공원 관리 규정상 개인 발전기 사용이 불가합니다.\n전기가 필요한 셀러는 전기 제공(⚡) 부스를 신청해 주세요. 전열기구는 1kW 이하만 가능합니다.",
      "scope": "REGION",
      "region": "서울",
      "audience": "ALL",
      "pinned": false,
      "urgent": false,
      "expiresAt": "2027-02-28",
      "createdAt": "2026-12-10T09:00:00.000Z",
      "author": "서울 운영자"
    },
    {
      "id": "n3",
      "title": "[강풍 대비] 송도 센트럴파크 크리스마스 마켓",
      "body": "행사 기간 해안가 강풍 예보가 있습니다.\n\n- 텐트 다리마다 모래주머니(10kg 이상)를 꼭 준비해 주세요.\n- 가벼운 진열대·배너는 사용을 자제해 주세요.\n- 개최 여부는 12/25(금) 18시에 다시 안내드립니다.",
      "scope": "EVENT",
      "eventId": "e2",
      "audience": "APPLICANTS",
      "pinned": false,
      "urgent": true,
      "createdAt": "2026-12-15T09:00:00.000Z",
      "author": "인천 운영자"
    },
    {
      "id": "n4",
      "title": "[입차 안내] 월미도 연말 바다 야시장",
      "body": "푸드트럭은 14시까지 월미문화로 해안 진입로로 입차해 주세요.\n일반 부스는 14시 30분까지 세팅을 마쳐 주세요. 주차는 월미공원 공영주차장을 이용해 주세요.",
      "scope": "EVENT",
      "eventId": "e1",
      "audience": "APPROVED",
      "pinned": false,
      "urgent": false,
      "createdAt": "2026-12-14T09:00:00.000Z",
      "author": "인천 운영자"
    },
    {
      "id": "n5",
      "title": "[새 행사] 분당 율동공원 로컬 장터",
      "body": "경기 성남시 지역에 새 행사가 열렸어요.\n\n▶ 일시: 1월 30일(토) 10:00~16:00\n▶ 장소: 율동공원 잔디광장\n▶ 신청 마감: 1월 26일(화)\n\n행사 보드에서 도면을 보고 바로 신청하세요.",
      "scope": "REGION",
      "region": "경기",
      "eventId": "e8",
      "audience": "ALL",
      "pinned": false,
      "urgent": false,
      "expiresAt": "2027-01-26",
      "author": "자동 알림",
      "createdAt": "2026-12-10T09:00:00.000Z"
    }
  ],
  "noticeReads": [
    {
      "noticeId": "n1",
      "sellerId": "s1",
      "readAt": "2026-12-02T09:00:00.000Z"
    },
    {
      "noticeId": "n1",
      "sellerId": "s2",
      "readAt": "2026-12-02T09:00:00.000Z"
    },
    {
      "noticeId": "n1",
      "sellerId": "s4",
      "readAt": "2026-12-02T09:00:00.000Z"
    },
    {
      "noticeId": "n1",
      "sellerId": "s8",
      "readAt": "2026-12-02T09:00:00.000Z"
    },
    {
      "noticeId": "n1",
      "sellerId": "s12",
      "readAt": "2026-12-02T09:00:00.000Z"
    },
    {
      "noticeId": "n1",
      "sellerId": "s13",
      "readAt": "2026-12-02T09:00:00.000Z"
    },
    {
      "noticeId": "n1",
      "sellerId": "s16",
      "readAt": "2026-12-02T09:00:00.000Z"
    },
    {
      "noticeId": "n1",
      "sellerId": "s18",
      "readAt": "2026-12-02T09:00:00.000Z"
    },
    {
      "noticeId": "n2",
      "sellerId": "s18",
      "readAt": "2026-12-11T09:00:00.000Z"
    },
    {
      "noticeId": "n3",
      "sellerId": "s12",
      "readAt": "2026-12-15T10:00:00.000Z"
    },
    {
      "noticeId": "n4",
      "sellerId": "s1",
      "readAt": "2026-12-14T10:00:00.000Z"
    },
    {
      "noticeId": "n4",
      "sellerId": "s11",
      "readAt": "2026-12-14T12:00:00.000Z"
    }
  ],
  "documents": [
    {
      "id": "d1",
      "sellerId": "s1",
      "kind": "businessLicense",
      "fileName": "businessLicense.jpg",
      "status": "VERIFIED",
      "uploadedAt": "2026-10-02T09:00:00.000Z",
      "reviewedAt": "2026-10-02T15:00:00.000Z"
    },
    {
      "id": "d2",
      "sellerId": "s1",
      "kind": "healthCert",
      "fileName": "healthCert.jpg",
      "status": "VERIFIED",
      "uploadedAt": "2026-10-02T09:00:00.000Z",
      "reviewedAt": "2026-10-02T15:00:00.000Z",
      "expiresAt": "2027-06-30"
    },
    {
      "id": "d3",
      "sellerId": "s1",
      "kind": "insurance",
      "fileName": "insurance.jpg",
      "status": "VERIFIED",
      "uploadedAt": "2026-10-02T09:00:00.000Z",
      "reviewedAt": "2026-10-02T15:00:00.000Z",
      "expiresAt": "2027-03-31"
    },
    {
      "id": "d4",
      "sellerId": "s1",
      "kind": "vehicleReg",
      "fileName": "vehicleReg.jpg",
      "status": "VERIFIED",
      "uploadedAt": "2026-10-02T09:00:00.000Z",
      "reviewedAt": "2026-10-02T15:00:00.000Z"
    },
    {
      "id": "d5",
      "sellerId": "s5",
      "kind": "businessLicense",
      "fileName": "businessLicense.jpg",
      "status": "VERIFIED",
      "uploadedAt": "2026-10-05T09:00:00.000Z",
      "reviewedAt": "2026-10-05T15:00:00.000Z"
    },
    {
      "id": "d6",
      "sellerId": "s5",
      "kind": "healthCert",
      "fileName": "healthCert.jpg",
      "status": "PENDING",
      "uploadedAt": "2026-12-14T09:00:00.000Z",
      "expiresAt": "2027-08-31"
    },
    {
      "id": "d7",
      "sellerId": "s5",
      "kind": "insurance",
      "fileName": "insurance.jpg",
      "status": "VERIFIED",
      "uploadedAt": "2026-10-05T09:00:00.000Z",
      "reviewedAt": "2026-10-05T15:00:00.000Z",
      "expiresAt": "2027-05-31"
    },
    {
      "id": "d8",
      "sellerId": "s2",
      "kind": "healthCert",
      "fileName": "healthCert.jpg",
      "status": "VERIFIED",
      "uploadedAt": "2026-01-05T09:00:00.000Z",
      "reviewedAt": "2026-01-05T15:00:00.000Z",
      "expiresAt": "2026-12-31"
    },
    {
      "id": "d9",
      "sellerId": "s2",
      "kind": "insurance",
      "fileName": "insurance.jpg",
      "status": "PENDING",
      "uploadedAt": "2026-12-13T09:00:00.000Z",
      "expiresAt": "2027-12-31"
    },
    {
      "id": "d10",
      "sellerId": "s17",
      "kind": "businessLicense",
      "fileName": "businessLicense.jpg",
      "status": "VERIFIED",
      "uploadedAt": "2026-11-02T09:00:00.000Z",
      "reviewedAt": "2026-11-02T15:00:00.000Z"
    },
    {
      "id": "d11",
      "sellerId": "s17",
      "kind": "healthCert",
      "fileName": "healthCert.jpg",
      "status": "VERIFIED",
      "uploadedAt": "2026-01-11T09:00:00.000Z",
      "reviewedAt": "2026-01-11T15:00:00.000Z",
      "expiresAt": "2027-01-10"
    },
    {
      "id": "d12",
      "sellerId": "s17",
      "kind": "insurance",
      "fileName": "insurance.jpg",
      "status": "VERIFIED",
      "uploadedAt": "2026-11-02T09:00:00.000Z",
      "reviewedAt": "2026-11-02T15:00:00.000Z",
      "expiresAt": "2027-10-31"
    },
    {
      "id": "d13",
      "sellerId": "s8",
      "kind": "insurance",
      "fileName": "insurance.jpg",
      "status": "REJECTED",
      "uploadedAt": "2026-12-09T09:00:00.000Z",
      "reviewedAt": "2026-12-09T15:00:00.000Z",
      "expiresAt": "2027-06-30",
      "reviewNote": "보험증권 사진이 흐려 보장 기간을 확인할 수 없습니다. 다시 촬영해 올려 주세요."
    },
    {
      "id": "d14",
      "sellerId": "s12",
      "kind": "healthCert",
      "fileName": "healthCert.jpg",
      "status": "PENDING",
      "uploadedAt": "2026-12-15T09:00:00.000Z",
      "expiresAt": "2027-04-30"
    },
    {
      "id": "d15",
      "sellerId": "s19",
      "kind": "businessLicense",
      "fileName": "businessLicense.jpg",
      "status": "PENDING",
      "uploadedAt": "2026-12-15T09:00:00.000Z"
    },
    {
      "id": "d16",
      "sellerId": "s23",
      "kind": "businessLicense",
      "fileName": "businessLicense.jpg",
      "status": "VERIFIED",
      "uploadedAt": "2026-12-01T09:00:00.000Z",
      "reviewedAt": "2026-12-01T15:00:00.000Z"
    },
    {
      "id": "d17",
      "sellerId": "s23",
      "kind": "healthCert",
      "fileName": "healthCert.jpg",
      "status": "VERIFIED",
      "uploadedAt": "2026-12-01T09:00:00.000Z",
      "reviewedAt": "2026-12-01T15:00:00.000Z",
      "expiresAt": "2027-12-31"
    },
    {
      "id": "d18",
      "sellerId": "s23",
      "kind": "insurance",
      "fileName": "insurance.jpg",
      "status": "VERIFIED",
      "uploadedAt": "2026-12-01T09:00:00.000Z",
      "reviewedAt": "2026-12-01T15:00:00.000Z",
      "expiresAt": "2027-12-31"
    },
    {
      "id": "d19",
      "sellerId": "s23",
      "kind": "vehicleReg",
      "fileName": "vehicleReg.jpg",
      "status": "VERIFIED",
      "uploadedAt": "2026-12-01T09:00:00.000Z",
      "reviewedAt": "2026-12-01T15:00:00.000Z"
    }
  ],
  "admins": [
    {
      "id": "hq",
      "name": "본사 관리자",
      "role": "HQ",
      "regions": [],
      "phone": "010-1234-5678"
    },
    {
      "id": "m-seoul",
      "name": "서울 운영자",
      "role": "REGION",
      "regions": [
        "서울"
      ],
      "phone": "010-2000-0001"
    },
    {
      "id": "m-gyeonggi",
      "name": "경기 운영자",
      "role": "REGION",
      "regions": [
        "경기"
      ],
      "phone": "010-2000-0002"
    },
    {
      "id": "m-incheon",
      "name": "인천 운영자",
      "role": "REGION",
      "regions": [
        "인천"
      ],
      "phone": "010-2000-0003"
    }
  ],
  "notifications": [
    {
      "id": "m1",
      "sellerId": "s1",
      "kind": "APPROVED",
      "title": "[입점 확정] 월미도 연말 바다 야시장",
      "body": "F-01 부스로 입점이 확정되었습니다. 내 신청 현황에서 행사 안내문을 꼭 확인해 주세요.",
      "link": "/my",
      "createdAt": "2026-12-02T15:00:00.000Z",
      "readAt": "2026-12-02T18:00:00.000Z",
      "sms": "SENT",
      "sentAt": "2026-12-02T15:05:00.000Z"
    },
    {
      "id": "m2",
      "sellerId": "s8",
      "kind": "REJECTED",
      "title": "[신청 반려] 송도 센트럴파크 크리스마스 마켓",
      "body": "신청이 반려되었습니다. 사유: 판매 품목 사진 미제출 및 동일 품목 셀러 다수. 다른 지점 행사 신청을 권장드립니다.",
      "link": "/my",
      "createdAt": "2026-12-08T15:00:00.000Z",
      "sms": "SENT",
      "sentAt": "2026-12-08T15:05:00.000Z"
    },
    {
      "id": "m3",
      "sellerId": "s8",
      "kind": "DOC_REJECTED",
      "title": "[서류 반려] 영업배상책임보험",
      "body": "사유: 보험증권 사진이 흐려 보장 기간을 확인할 수 없습니다. 다시 촬영해 올려 주세요.\n내 서류에서 다시 올려 주세요.",
      "link": "/my/docs",
      "createdAt": "2026-12-09T15:00:00.000Z",
      "sms": "QUEUED"
    },
    {
      "id": "m4",
      "sellerId": "s5",
      "kind": "DOC_VERIFIED",
      "title": "[서류 확인] 사업자등록증",
      "body": "운영팀이 서류를 확인했습니다.",
      "link": "/my/docs",
      "createdAt": "2026-10-05T15:00:00.000Z",
      "readAt": "2026-10-05T16:00:00.000Z",
      "sms": "SKIPPED"
    },
    {
      "id": "m5",
      "sellerId": "s5",
      "kind": "NEW_EVENT",
      "title": "[새 행사] 연남동 경의선숲길 골목마켓",
      "body": "관심 지역(서울)에 새 행사가 열렸어요. 신청 마감: 12월 23일(수)",
      "link": "/event?id=e5",
      "createdAt": "2026-12-01T09:00:00.000Z",
      "sms": "QUEUED"
    }
  ],
  "inquiries": [
    {
      "id": "q1",
      "orgName": "수원 행궁동 상인회",
      "contactName": "정민호",
      "phone": "010-3100-2201",
      "email": "haenggung@example.com",
      "region": "경기 수원시 팔달구",
      "venue": "행궁동 공방거리 일대",
      "preferredDate": "2027-04-17",
      "scale": "5천~1만 명",
      "kind": "BOTH",
      "message": "봄 축제 기간에 맞춰 주말 이틀 동안 프리마켓과 푸드트럭을 함께 열고 싶습니다. 거리 통제는 상인회에서 협조 가능합니다.",
      "status": "NEW",
      "createdAt": "2026-12-15T10:20:00.000Z"
    },
    {
      "id": "q2",
      "orgName": "마포구 ○○아파트 입주자대표회의",
      "contactName": "한지수",
      "phone": "02-300-1234",
      "region": "서울 마포구",
      "venue": "단지 내 중앙광장",
      "preferredDate": "2027-03-13",
      "scale": "1천 명 미만",
      "kind": "FLEA",
      "message": "입주민 대상 플리마켓을 처음 열어 보려고 합니다. 부스 20개 정도 규모로 가능한지, 비용은 어떻게 되는지 궁금합니다.",
      "status": "CONTACTED",
      "adminMemo": "12/16 통화 — 3월 둘째 주 토요일 희망, 현장 답사 일정 조율 중",
      "handledBy": "서울 운영자",
      "createdAt": "2026-12-12T08:00:00.000Z",
      "updatedAt": "2026-12-16T02:00:00.000Z"
    },
    {
      "id": "q3",
      "orgName": "인천 송도 ○○기업 사내행사팀",
      "contactName": "오세라",
      "phone": "010-5520-7788",
      "region": "인천 연수구",
      "venue": "사옥 앞 광장",
      "scale": "1천~5천 명",
      "kind": "FOOD_TRUCK",
      "message": "임직원 가족 초청 행사에 푸드트럭 5대 정도를 불러 운영하고 싶습니다. 5월 중 평일 점심 가능 여부 문의드립니다.",
      "status": "NEW",
      "createdAt": "2026-12-14T05:30:00.000Z"
    }
  ]
}$seed$::jsonb);
select public.reset_demo_inquiries($seed${
  "inquiries": [
    {
      "id": "q1",
      "orgName": "수원 행궁동 상인회",
      "contactName": "정민호",
      "phone": "010-3100-2201",
      "email": "haenggung@example.com",
      "region": "경기 수원시 팔달구",
      "venue": "행궁동 공방거리 일대",
      "preferredDate": "2027-04-17",
      "scale": "5천~1만 명",
      "kind": "BOTH",
      "message": "봄 축제 기간에 맞춰 주말 이틀 동안 프리마켓과 푸드트럭을 함께 열고 싶습니다. 거리 통제는 상인회에서 협조 가능합니다.",
      "status": "NEW",
      "createdAt": "2026-12-15T10:20:00.000Z"
    },
    {
      "id": "q2",
      "orgName": "마포구 ○○아파트 입주자대표회의",
      "contactName": "한지수",
      "phone": "02-300-1234",
      "region": "서울 마포구",
      "venue": "단지 내 중앙광장",
      "preferredDate": "2027-03-13",
      "scale": "1천 명 미만",
      "kind": "FLEA",
      "message": "입주민 대상 플리마켓을 처음 열어 보려고 합니다. 부스 20개 정도 규모로 가능한지, 비용은 어떻게 되는지 궁금합니다.",
      "status": "CONTACTED",
      "adminMemo": "12/16 통화 — 3월 둘째 주 토요일 희망, 현장 답사 일정 조율 중",
      "handledBy": "서울 운영자",
      "createdAt": "2026-12-12T08:00:00.000Z",
      "updatedAt": "2026-12-16T02:00:00.000Z"
    },
    {
      "id": "q3",
      "orgName": "인천 송도 ○○기업 사내행사팀",
      "contactName": "오세라",
      "phone": "010-5520-7788",
      "region": "인천 연수구",
      "venue": "사옥 앞 광장",
      "scale": "1천~5천 명",
      "kind": "FOOD_TRUCK",
      "message": "임직원 가족 초청 행사에 푸드트럭 5대 정도를 불러 운영하고 싶습니다. 5월 중 평일 점심 가능 여부 문의드립니다.",
      "status": "NEW",
      "createdAt": "2026-12-14T05:30:00.000Z"
    }
  ]
}$seed$::jsonb);
select public.reset_demo_seller_extras($seed${
  "events": [
    {
      "id": "e1",
      "fieldContact": "현장 매니저 한바다 010-3300-1001",
      "payAccount": "국민은행 000000-00-000000 (주)마켓메이트 · 시연용"
    },
    {
      "id": "e2",
      "fieldContact": "현장 매니저 송도윤 010-3300-1002",
      "payAccount": "국민은행 000000-00-000000 (주)마켓메이트 · 시연용"
    },
    {
      "id": "e3",
      "payAccount": "국민은행 000000-00-000000 (주)마켓메이트 · 시연용"
    },
    {
      "id": "e4",
      "fieldContact": "현장 매니저 서은숲 010-3300-1004",
      "payAccount": "국민은행 000000-00-000000 (주)마켓메이트 · 시연용"
    },
    {
      "id": "e5",
      "payAccount": "국민은행 000000-00-000000 (주)마켓메이트 · 시연용"
    },
    {
      "id": "e6",
      "payAccount": "국민은행 000000-00-000000 (주)마켓메이트 · 시연용"
    },
    {
      "id": "e7",
      "payAccount": "국민은행 000000-00-000000 (주)마켓메이트 · 시연용"
    },
    {
      "id": "e8",
      "payAccount": "국민은행 000000-00-000000 (주)마켓메이트 · 시연용"
    },
    {
      "id": "e9",
      "payAccount": "국민은행 000000-00-000000 (주)마켓메이트 · 시연용"
    }
  ],
  "applications": [
    {
      "id": "a2",
      "payStatus": "REPORTED",
      "payDepositor": "이서연",
      "payReportedAt": "2026-12-14T03:00:00.000Z"
    },
    {
      "id": "a9",
      "payStatus": "REPORTED",
      "payDepositor": "임하준",
      "payReportedAt": "2026-12-14T03:00:00.000Z"
    },
    {
      "id": "a13",
      "payStatus": "REPORTED",
      "payDepositor": "김민준",
      "payReportedAt": "2026-12-14T03:00:00.000Z"
    },
    {
      "id": "a33",
      "withdrawReason": "차량 정비가 길어져 이 날은 참가가 어렵습니다. 죄송합니다.",
      "withdrawRequestedAt": "2026-12-15T09:30:00.000Z"
    },
    {
      "id": "a39",
      "payStatus": "CONFIRMED",
      "payDepositor": "김민준",
      "payReportedAt": "2026-12-14T03:00:00.000Z",
      "payConfirmedAt": "2026-12-14T08:00:00.000Z"
    },
    {
      "id": "a41",
      "payStatus": "CONFIRMED",
      "payDepositor": "최유나",
      "payReportedAt": "2026-12-14T03:00:00.000Z",
      "payConfirmedAt": "2026-12-14T08:00:00.000Z"
    }
  ]
}$seed$::jsonb);
