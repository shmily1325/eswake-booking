BEGIN;

-- Generated from ES_WAKE_2026_會員回顧_手機對稿版.xlsx
-- Normal accounts update the wrapped title; household accounts update each rider.

DELETE FROM public.member_yearly_wrapped
WHERE member_id = '2b23653a-7508-4745-8645-704cdcc31c15'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = 'ES 地縛靈',
    title_copy = '我們合理懷疑，你住在這裡。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '3ba83648-1f69-418a-8939-76a83e7014cb'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '頒獎台常客',
    title_copy = '今年的頒獎台，總有你的位子。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '0d2d60a7-c0f5-449f-b81c-dd02fcb4e947'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '各船釘子戶',
    title_copy = '船班可以換，她的位置不能少。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'fc6b3861-21ea-4a32-8ce0-8ee7e5561cdf'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '頒獎台常客',
    title_copy = '今年的頒獎台，總有你的位子。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '18740963-46c3-4596-8089-5f02a8b86827'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '來自 SH 的滑手',
    title_copy = '拿著 SH 的板，滑 ES 的浪。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '6f749f53-d939-470d-a02d-6b9cbc3f1a19'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '獎牌收割機',
    title_copy = '今年的頒獎台，幾乎成了固定席。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'ddc05a94-3205-4f2d-916d-ad0ad8f5495e'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '滿分男',
    title_copy = '但他 TS 跳不高。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'abe320ff-57fa-45b8-87e8-64594c864685'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '艦隊收藏家',
    title_copy = '今年的船，你幾乎都坐過。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '458457c2-ff80-47dd-a4ee-93c788710a68'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '拆蛋專家',
    title_copy = '蛋蛋逃不掉，180 也一樣。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '304dbbb1-b5a2-4034-b019-edf90037ff19'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = 'ES 商品部水上分部',
    title_copy = '有賣天上的小狗嗎?',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'f20baea4-dc75-4e8e-ab1c-5bda5c3b508e'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '水陸雙修',
    title_copy = '水上練浪，陸上練功。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'ba691903-1596-401c-b156-c7cdbea1c827'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '浪上有牌',
    title_copy = '每一面獎牌，都是練習留下的證明。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '6e062753-7d09-43b6-9025-7b7ea0a77d64'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '冠軍航線',
    title_copy = '今年這條航線，直通冠軍。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'de30c744-ad1e-4e97-bd66-5336dec832d2'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '浪上有牌',
    title_copy = '每一面獎牌，都是練習留下的證明。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'd1aca85b-d66d-4b2d-9a52-2346740b3f26'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '客服下水中',
    title_copy = '笑裡藏刀，訊息有問必答，水上有浪必滑。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'e5ca5ed1-3e4f-4f31-882b-f255196384b2'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '週末破曉組',
    title_copy = '週末天一亮，船上就有你。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '495459f0-1167-4e69-ace4-6c647712e780'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '仙風浪骨',
    title_copy = '半仙一出手，便知有沒有。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'e9f17a97-c0c3-496c-a001-bcf69ec91f8b'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '平日晨浪班',
    title_copy = '平日早晨，先下水再開機。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '81e362bd-c64e-4283-a986-925c08b8ac9a'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '水陸兩棲類',
    title_copy = '水上練浪，陸上練功，熱愛不只一種形式。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'd204edd6-be00-4c21-bc32-aa7c20b488e7'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '自由航線',
    title_copy = '不設固定航線，哪一艘船都有你的位子。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'fca40563-13d7-4f57-a41e-f7a6e4004fe0'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = 'OLLIE 大濕',
    title_copy = '沒有跳 50 個 OLLIE 不會起來。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'dd3198ac-dcb2-47f9-bf60-40ee3aa191ed'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '週末午後班',
    title_copy = '週末的午後，是你的固定浪班。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'd3c7ea05-1e21-4e48-9f08-81301eb7e17a'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '水陸雙修',
    title_copy = '水上練浪，陸上練功。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '75b60288-03e2-43f3-9169-a235e5ef4cee'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '浪上有牌',
    title_copy = '每一面獎牌，都是練習留下的證明。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '1e52a465-e01d-4086-9766-81ef3037377e'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '艦隊收藏家',
    title_copy = '今年的船，你幾乎都坐過。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'df74cc05-c571-49d8-86e7-3ae4a7e95354'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '自由航線',
    title_copy = '不設固定航線，哪一艘船都有你的位子。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '5e0f4223-50e7-4c7a-b7c1-4cc5eb8649f3'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '平日早鳥',
    title_copy = '平日天一亮，先下水再開機。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'feccd006-f701-46e1-8154-4fd4cd44c016'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '第一班船票',
    title_copy = '太陽還沒醒，你已經下水。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '8554d735-df41-4f7f-978e-747010ea52be'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '冠軍航線',
    title_copy = 'KPI爆棚，今年這條航線，直通冠軍。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '058f57e3-8264-4303-b4f1-a0eb5241ac37'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '浪上有牌',
    title_copy = '每一面獎牌，都是練習留下的證明。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '85a95fd6-78c9-4bfc-9da5-9a8aac57adb8'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '艦隊收藏家',
    title_copy = '今年的船，你幾乎都坐過。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '3bdeb97c-64c9-4145-b58c-4743b6e11cfd'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '自由航線',
    title_copy = '不設固定航線，哪一艘船都有你的位子。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'cd25ed11-56de-49ee-ab7b-af0566557c4c'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '水陸兩棲類',
    title_copy = '水上練浪，陸上練功，熱愛不只一種形式。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '514a431f-504f-4542-99ef-5da22af06a81'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '第一班船票',
    title_copy = '太陽還沒醒，你已經下水。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '362e4b78-5cdd-46b6-be94-f4ea7e1835b7'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '四季追浪人',
    title_copy = '從年初滑到年尾，浪沒有停過。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '9e3e6e79-70a3-4587-b4bd-2c1203935bdf'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '教練全圖鑑',
    title_copy = '每位教練，都教過你一種浪。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'a63a8478-bcbd-418f-ac0e-db6610067477'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '第一班船票',
    title_copy = '太陽還沒醒，你已經下水。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'c9c14432-7428-4386-980b-a0c76f51d58e'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '晨浪開門組',
    title_copy = '週末天一亮，你已經替浪開門。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '663239a2-b44b-4ded-841c-20bf85d84ad5'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '平日晨浪班',
    title_copy = '平日早晨，先下水再開機。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '11113cd9-84e3-4bf3-a403-3cc6275383b6'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '水陸雙修',
    title_copy = '水上練浪，陸上練功。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '268af076-9f44-4dd0-8a39-b26f92caa89b'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '第一班船票',
    title_copy = '太陽還沒醒，你已經下水。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '2c4b46a1-3697-4f99-8b09-3c007d828881'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '平日下午班',
    title_copy = '別人在上班，你在浪上打卡。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'e30c184c-89cb-421f-9af7-116a914a46d9'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '平日下午班',
    title_copy = '別人在上班，你在浪上打卡。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'a1c9bf7f-371f-4274-b77b-8e7841cfe398'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '週末破曉組',
    title_copy = '週末天一亮，船上就有你。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '78505862-6970-42f7-a40c-9aa203ef7202'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '週末午後班',
    title_copy = '週末的午後，是你的固定浪班。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '8220208a-fb4b-4fa0-acf7-70017f1ab889'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '平日水手',
    title_copy = '平日，才是你的水上主場。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'b6ac917a-4675-406a-83f8-9a58003c2cc4'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '平日早鳥',
    title_copy = '平日天一亮，先下水再開機。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '184e73fa-4a8b-4910-8148-cecd796b4a9c'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '平日下午班',
    title_copy = '別人在上班，你在浪上打卡。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '17e25aa5-4496-4801-9314-d33e5a70711f'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '午後浪班',
    title_copy = '午後一到，準時上浪。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'bada6b87-6b8d-46c4-b7cd-36859ccffb68'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '黑豹 本命',
    title_copy = '今年的浪，大多由黑豹寫下。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '1cba65bc-cd22-4a62-aca7-518d202167c2'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '今年有浪',
    title_copy = '今年，你也在水上留下了自己的浪。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'e4bc7e33-c003-456d-9912-6bb81d3da2d6'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '晨浪開門組',
    title_copy = '週末天一亮，你已經替浪開門。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '029841df-ac2e-43dc-be5c-646208374535'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '平日水手',
    title_copy = '平日，才是你的水上主場。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '6dc2d292-153f-4d95-8054-90759f9cc8b3'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '黑豹 本命',
    title_copy = '今年的浪，大多由黑豹寫下。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'd97d196c-f90b-4e63-9926-f6be12a30ecf'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '平日下午班',
    title_copy = '別人在上班，你在浪上打卡。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'd2f09c8a-cedc-4d75-849b-96f798c8dffd'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '今年有浪',
    title_copy = '今年，你也在水上留下了自己的浪。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '43dc2e23-a383-41ad-a77a-5ab1b6aebc0b'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '週末浪人',
    title_copy = '週末不排別的，只排浪。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '7c129941-092a-477d-8fd5-3acd6f5ee648'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '週末破曉組',
    title_copy = '週末天一亮，船上就有你。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'd63a0149-b0ad-4d2f-900f-f739fa3a8a34'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '晨浪開門組',
    title_copy = '週末天一亮，你已經替浪開門。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '44ed15fa-a4a7-4fa2-9d90-f7f158ee26d4'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '黑豹 本命',
    title_copy = '今年的浪，大多由黑豹寫下。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '612ac1bf-b40a-44b6-9b20-f61a774bda19'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '平日晨浪班',
    title_copy = '平日早晨，先下水再開機。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '474b5c0b-fd66-4de8-8be1-a7760fdf1eeb'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '週末午後班',
    title_copy = '週末的午後，是你的固定浪班。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '964b011a-af42-4015-a382-926198b4f106'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '長期船票',
    title_copy = '這張船票，一路用了一整年。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'c1ba5dec-1a37-4dfd-a60c-0a3d510de57f'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '週末破曉組',
    title_copy = '週末天一亮，船上就有你。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'ae2ce549-9bcb-4d64-bfe4-ddda189e32c4'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '平日早鳥',
    title_copy = '平日天一亮，先下水再開機。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'df0b28ca-aa3b-4bbc-b916-3496867f8ae6'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = 'SC → FR 大師',
    title_copy = '但他會教你 BR。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'da0d1a56-f749-4966-b040-d5020382e149'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '週末午後班',
    title_copy = '週末的午後，是你的固定浪班。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'c0fcb78a-5f1d-4395-8e29-edaea9915cfe'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '夕浪收班',
    title_copy = '白天散場後，才輪到你的浪。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '185f6796-259e-45b7-986c-29bb4a5eb3be'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '週末午後班',
    title_copy = '週末的午後，是你的固定浪班。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'a9d7a6d2-0ea0-4719-bb61-318f28035c08'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '平日水手',
    title_copy = '平日，才是你的水上主場。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '4e634e5e-f3fd-4f3e-9b3c-578230af8054'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '晨浪開門組',
    title_copy = '週末天一亮，你已經替浪開門。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '9faf1901-0204-4099-b2a5-4eceb552ab94'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '今年有浪',
    title_copy = '今年，你也在水上留下了自己的浪。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'a31c403a-6386-4153-8f07-0b9fed6450d1'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '週末破曉組',
    title_copy = '週末天一亮，船上就有你。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '7af6e202-4171-44e4-aaee-116a41e96770'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '稀有浪客',
    title_copy = '今年有來露個臉，明年請讓浪記得你。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '67eab425-a19b-4b61-99d3-98682baba771'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '記得常來',
    title_copy = '今年先暖身，下次多來幾趟。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '7ced8725-5335-43d6-b100-567b43fc3bbd'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '稀有浪客',
    title_copy = '今年有來露個臉，明年請讓浪記得你。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '1f8464f9-1c28-482f-812a-f1542423000c'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '記得常來',
    title_copy = '今年先暖身，下次多來幾趟。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'a98b7b44-978c-4f14-b0c7-60f56210e1f7'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '稀有浪客',
    title_copy = '今年有來露個臉，明年請讓浪記得你。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '1f933743-f46c-4133-b2f5-44f3be753eb7'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '記得常來',
    title_copy = '今年先暖身，下次多來幾趟。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '39fdf716-0ed6-4b5a-bb2d-2511931b8e6a'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '稀有浪客',
    title_copy = '今年有來露個臉，明年請讓浪記得你。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '64da6889-e134-408e-ab9d-82e6c833c59d'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '記得常來',
    title_copy = '今年先暖身，下次多來幾趟。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'bedd30e1-defd-4410-915c-71ced8a7b95e'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '稀有浪客',
    title_copy = '今年有來露個臉，明年請讓浪記得你。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'ff5969bc-7edf-4fdc-a4cc-b925a0dc8b94'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '記得常來',
    title_copy = '今年先暖身，下次多來幾趟。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '32cd83d7-2e56-441b-bbc4-bbe8a9a3d852'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '稀有浪客',
    title_copy = '今年有來露個臉，明年請讓浪記得你。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'a819a700-352e-4691-9d81-afbd8e9c9ad3'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '記得常來',
    title_copy = '今年先暖身，下次多來幾趟。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'c71ca7df-306e-4073-92d3-c079080e0b85'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '稀有浪客',
    title_copy = '今年有來露個臉，明年請讓浪記得你。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'bf9423c8-5eee-4ffd-8114-0f41f6a1c1eb'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '記得常來',
    title_copy = '今年先暖身，下次多來幾趟。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'c2a08188-d995-4a67-9a54-2847b4ae53ae'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '稀有浪客',
    title_copy = '今年有來露個臉，明年請讓浪記得你。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '44352c36-08cd-4bba-a93b-f5fa841c103d'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '記得常來',
    title_copy = '今年先暖身，下次多來幾趟。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'b91b720d-1668-487d-877a-0278bbb97e92'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '稀有浪客',
    title_copy = '今年有來露個臉，明年請讓浪記得你。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'ff77d486-d0f2-4adf-a39b-2900470d27df'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '記得常來',
    title_copy = '今年先暖身，下次多來幾趟。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'e6bfa7f7-40d8-4f5c-80d8-9ac229c7fa23'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '稀有浪客',
    title_copy = '今年有來露個臉，明年請讓浪記得你。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '74c0087b-1b9d-444e-bdaf-b6231a5011cf'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '記得常來',
    title_copy = '今年先暖身，下次多來幾趟。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '22e54320-90fe-4213-b9ac-f025634217c5'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '稀有浪客',
    title_copy = '今年有來露個臉，明年請讓浪記得你。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'bdd9be7a-80ec-4208-bbe8-4167f2d6910b'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '記得常來',
    title_copy = '今年先暖身，下次多來幾趟。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '298a0da7-ef4d-4824-a92f-79e38e4a1493'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '稀有浪客',
    title_copy = '今年有來露個臉，明年請讓浪記得你。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '2e8d9497-73d3-45bb-953e-e5714e9eb5d8'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '記得常來',
    title_copy = '今年先暖身，下次多來幾趟。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'd1782001-fae3-4d50-afc7-a39ebc3e6550'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '稀有浪客',
    title_copy = '今年有來露個臉，明年請讓浪記得你。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '90a489bc-5edc-4270-aaae-27a4a58cd8c6'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '稀有浪客',
    title_copy = '今年有來露個臉，明年請讓浪記得你。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'a629d637-28ca-46c1-8b16-e35fbb007830'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '記得常來',
    title_copy = '今年先暖身，下次多來幾趟。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'd628bac8-b150-49aa-84c0-25d620263e7e'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '記得常來',
    title_copy = '今年先暖身，下次多來幾趟。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '54fa47e7-fd36-4d5d-9791-6df3ddf9975b'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '稀有浪客',
    title_copy = '今年有來露個臉，明年請讓浪記得你。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '2926e61f-4c3d-4d78-b414-fff72ac4ec67'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '記得常來',
    title_copy = '今年先暖身，下次多來幾趟。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '6310cca6-bad4-489c-9962-28a6328631b7'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '稀有浪客',
    title_copy = '今年有來露個臉，明年請讓浪記得你。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '5bf94f15-7a2c-4c19-aa44-167fb450acb0'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '記得常來',
    title_copy = '今年先暖身，下次多來幾趟。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'fe8161db-c9b4-4dc9-be6c-b34ffe0dcfa6'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '稀有浪客',
    title_copy = '今年有來露個臉，明年請讓浪記得你。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '0b15ebb7-9892-48cb-ad0c-b7f1de3b2d41'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '記得常來',
    title_copy = '今年先暖身，下次多來幾趟。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'fadb001e-859f-47e0-9b18-3ce0474d8f7c'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '稀有浪客',
    title_copy = '今年有來露個臉，明年請讓浪記得你。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '78efa33a-e228-4bb2-8bfb-0a3dc900e536'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '記得常來',
    title_copy = '今年先暖身，下次多來幾趟。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '19ca0a9b-1759-4549-97b7-84743dd4d1df'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '稀有浪客',
    title_copy = '今年有來露個臉，明年請讓浪記得你。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '82fb4ecf-5979-44cc-a167-d0783a578aa7'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '記得常來',
    title_copy = '今年先暖身，下次多來幾趟。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '05b9e008-47d6-4622-9ac8-363a1404b6ba'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '稀有浪客',
    title_copy = '今年有來露個臉，明年請讓浪記得你。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '97ac7f9a-c5e7-49a4-92f5-5926203b9020'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '記得常來',
    title_copy = '今年先暖身，下次多來幾趟。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '8a1e5771-9ad4-4509-8763-2fb5ba895cb5'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '稀有浪客',
    title_copy = '今年有來露個臉，明年請讓浪記得你。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '0f9f8aed-6cd5-4400-b45e-671f0a5dc477'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '記得常來',
    title_copy = '今年先暖身，下次多來幾趟。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '0820c041-53c1-4ad1-bf31-eec08332cf2a'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '稀有浪客',
    title_copy = '今年有來露個臉，明年請讓浪記得你。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '1a950576-053f-4f57-bb9c-c96a346005bb'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '記得常來',
    title_copy = '今年先暖身，下次多來幾趟。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'c6900887-2f0a-4235-9ddd-c0c082c4d0ae'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '稀有浪客',
    title_copy = '今年有來露個臉，明年請讓浪記得你。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '3b6816c0-8b25-4577-b4d1-5cc9d2a03d17'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '記得常來',
    title_copy = '今年先暖身，下次多來幾趟。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = '0abb7627-880a-468c-92ea-9382f6531df9'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '稀有浪客',
    title_copy = '今年有來露個臉，明年請讓浪記得你。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'f0ce6bd0-5f9c-461f-8e0a-dffed1368543'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped
SET title = '記得常來',
    title_copy = '今年先暖身，下次多來幾趟。',
    title_source = 'manual',
    updated_at = now()
WHERE member_id = 'd67b0050-94f4-4fc2-ac7c-7bafe213300b'::UUID
  AND year = 2026;
UPDATE public.member_yearly_wrapped AS wrapped
SET rider_breakdown = (
      SELECT JSONB_AGG(
        CASE rider.item ->> 'name'
          WHEN 'Dexter' THEN
            rider.item || JSONB_BUILD_OBJECT(
              'title', '獎牌收割機',
              'title_copy', '今年的頒獎台，幾乎成了固定席。'
            )          WHEN 'Zoe' THEN
            rider.item || JSONB_BUILD_OBJECT(
              'title', '冠軍航線',
              'title_copy', '今年這條航線，直通冠軍。'
            )
          ELSE rider.item
        END
        ORDER BY rider.ordinality
      )
      FROM JSONB_ARRAY_ELEMENTS(wrapped.rider_breakdown)
        WITH ORDINALITY AS rider(item, ordinality)
    ),
    title_source = 'manual',
    updated_at = now()
WHERE wrapped.member_id = '3439ea59-8565-4eae-bd44-34214a594d91'::UUID
  AND wrapped.year = 2026;
UPDATE public.member_yearly_wrapped AS wrapped
SET rider_breakdown = (
      SELECT JSONB_AGG(
        CASE rider.item ->> 'name'
          WHEN '澤澤' THEN
            rider.item || JSONB_BUILD_OBJECT(
              'title', '金牌常客',
              'title_copy', '金牌不只一面，冠軍不只一次。'
            )          WHEN '甯甯' THEN
            rider.item || JSONB_BUILD_OBJECT(
              'title', '頒獎台常客',
              'title_copy', '今年的頒獎台，總有你的位子。'
            )
          ELSE rider.item
        END
        ORDER BY rider.ordinality
      )
      FROM JSONB_ARRAY_ELEMENTS(wrapped.rider_breakdown)
        WITH ORDINALITY AS rider(item, ordinality)
    ),
    title_source = 'manual',
    updated_at = now()
WHERE wrapped.member_id = '7d99128c-f292-4396-8431-2bab1880e307'::UUID
  AND wrapped.year = 2026;
UPDATE public.member_yearly_wrapped AS wrapped
SET rider_breakdown = (
      SELECT JSONB_AGG(
        CASE rider.item ->> 'name'
          WHEN 'Woody' THEN
            rider.item || JSONB_BUILD_OBJECT(
              'title', '獎牌收割機',
              'title_copy', '今年的頒獎台，幾乎成了固定席。'
            )          WHEN 'Timmy' THEN
            rider.item || JSONB_BUILD_OBJECT(
              'title', '頒獎台常客',
              'title_copy', '今年的頒獎台，總有你的位子。'
            )
          ELSE rider.item
        END
        ORDER BY rider.ordinality
      )
      FROM JSONB_ARRAY_ELEMENTS(wrapped.rider_breakdown)
        WITH ORDINALITY AS rider(item, ordinality)
    ),
    title_source = 'manual',
    updated_at = now()
WHERE wrapped.member_id = 'f67b29d2-e8b4-4be9-83e0-aad2c5e9d44f'::UUID
  AND wrapped.year = 2026;

COMMIT;
