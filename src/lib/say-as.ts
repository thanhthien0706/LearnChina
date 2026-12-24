// Pinyin có thanh nhẹ hoặc âm uốn lưỡi không có file mp3 riêng: đọc bằng giọng máy qua chữ Hán tương ứng.
// Chỉ dùng cho âm thanh, không hiển thị.
export const SAY_AS: Record<string, string> = Object.fromEntries(
  `māma=妈妈;gēge=哥哥;tā de=他的;tāmen=他们;hóng de=红的;máng ma=忙吗;lái ma=来吗;bái de=白的;nǎinai=奶奶;hǎo ma=好吗;
bǎo le=饱了;pǎo le=跑了;dìdi=弟弟;mèimei=妹妹;lèi ma=累吗;lèi le=累了;bàba=爸爸;xiūxi=休息;nǎr=哪儿;nàr=那儿;qù nǎr=去哪儿;
qù nàr=去那儿;zài nǎr=在哪儿;zài zhèr=在这儿;zhù nǎr=住哪儿;zhù zhèr=住这儿;huà huàr=画画儿;yíxiàr=一下儿;hǎowánr=好玩儿;
xiǎoháir=小孩儿;méi shìr=没事儿;liáotiānr=聊天儿;yìdiǎnr=一点儿;yíhuìr=一会儿;yíkuàir=一块儿;yǒudiǎnr=有点儿;
chàng gēr=唱歌儿;yǎnjìngr=眼镜儿;míngpáir=名牌儿;chàdiǎnr=差点儿;pángbiānr=旁边儿;hǎo diǎnr=好点儿;zhuōzi=桌子;
duōshao=多少;duōme=多么;qīngchu=清楚;liángkuai=凉快;zánmen=咱们;máfan=麻烦;míngzi=名字;dǒng ma=懂吗;lěng ma=冷吗;
zěnme=怎么;nuǎnhuo=暖和;wèile=为了;tòngkuai=痛快;dàifu=大夫;tàidu=态度;tāde=他的;dōngxi=东西;xiāoxi=消息;mántou=馒头;
dāozi=刀子;chāzi=叉子;sháozi=勺子;kuàizi=筷子;jiǎnzi=剪子;qiánzi=钳子;wūzi=屋子;yǐzi=椅子;guìzi=柜子;xiāngzi=箱子;
hézi=盒子;péngyou=朋友;juéde=觉得;biéde=别的;mǔqin=母亲;xǐhuan=喜欢;jiějie=姐姐;yǎnjing=眼睛;gāo de=高的;dī de=低的;
nán de=男的;nǚ de=女的;lǜ de=绿的;rènao=热闹;yuèliang=月亮;běnzi=本子;jiǎozi=饺子;tài guì le=太贵了;tài suān le=太酸了;
tài là le=太辣了;tài tián le=太甜了;tài xián le=太咸了;tài yóu le=太油了;tài pàng le=太胖了;tài yuǎn le=太远了;
tài lèi le=太累了;tài kùn le=太困了;tài lěng le=太冷了;tài rè le=太热了;ěrduo=耳朵;sǎngzi=嗓子;kèqi=客气;xiānsheng=先生;
shān shang=山上;chuán shang=船上;chuáng shang=床上;shíhou=时候;piàoliang=漂亮;xièxie=谢谢;bízi=鼻子;dùzi=肚子;
kùzi=裤子;qúnzi=裙子;bèizi=被子;lèi la=累啦;è ma=饿吗;è le=饿了;kě ma=渴吗;kě le=渴了;lěng le=冷了;dǒng le=懂了;
xiǎo le=小了;shǎo le=少了;duō le=多了;kū le=哭了;xiào le=笑了;hǎo le=好了;gūniang=姑娘;gānjìng=干净;shénme=什么;
nǐmen=你们;wǒmen=我们;zǎoshang=早上;wǎnshang=晚上;zhège=这个;dìfang=地方;zhème=这么;háizi=孩子;hǎo ba=好吧;lǎo de=老的;
érzi=儿子;cūnzi=村子;sūnzi=孙子;rènshi=认识;xiǎo ma=小吗;bāozi=包子;páozi=袍子;nǎli=哪里;nàli=那里;chī mántou=吃馒头;
chī jiǎozi=吃饺子;chī bāozi=吃包子;yí ge=一个;huàr=画儿;yǒu shíhou=有时候;mǎi dōngxi=买东西;méi guānxi=没关系;
yǒu yìsi=有意思;hùshi=护士;xuésheng shítáng=学生食堂;yīfu=衣服;háishi=还是;`
    .split(";")
    .map((x) => x.trim().split("="))
    .filter((x) => x.length === 2),
);
