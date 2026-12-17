import re
import string

URL_PATTERN = re.compile(r"https?://\S+|www\.\S+", re.IGNORECASE)
HTML_TAG_PATTERN = re.compile(r"<[^>]+>")
SOURCE_BOILERPLATE_PATTERN = re.compile(
    r"\b(kompas\s*\.?\s*com|detik\s*\.?\s*com|antaranews\s*\.?\s*com|"
    r"turnbackhoax\s*\.?\s*id|mafindo|baca\s+juga|halaman\s+selanjutnya|"
    r"simak\s+video|copyright|all\s+rights\s+reserved)\b",
    re.IGNORECASE,
)
NUMBER_PATTERN = re.compile(r"\d+")
PUNCTUATION_PATTERN = re.compile(f"[{re.escape(string.punctuation)}]")
NON_ALPHA_PATTERN = re.compile(r"[^a-z\s]")
REPEATED_CHAR_PATTERN = re.compile(r"(.)\1{2,}")
WHITESPACE_PATTERN = re.compile(r"\s+")

SLANG_MAP = {
    "yg": "yang",
    "dgn": "dengan",
    "utk": "untuk",
    "u/": "untuk",
    "krn": "karena",
    "karna": "karena",
    "klo": "kalau",
    "kl": "kalau",
    "klu": "kalau",
    "gak": "tidak",
    "ga": "tidak",
    "nggak": "tidak",
    "ngga": "tidak",
    "tdk": "tidak",
    "tak": "tidak",
    "gk": "tidak",
    "bkn": "bukan",
    "blm": "belum",
    "sdh": "sudah",
    "udh": "sudah",
    "udah": "sudah",
    "hrs": "harus",
    "bs": "bisa",
    "bgt": "banget",
    "org": "orang",
    "dlm": "dalam",
    "tsb": "tersebut",
    "dr": "dari",
    "pd": "pada",
    "jg": "juga",
    "aja": "saja",
    "aj": "saja",
    "sm": "sama",
    "sma": "sama",
    "tp": "tetapi",
    "tapi": "tetapi",
    "skrg": "sekarang",
    "skg": "sekarang",
    "emg": "memang",
    "mmg": "memang",
    "bnyk": "banyak",
    "byk": "banyak",
    "dpt": "dapat",
    "jd": "jadi",
    "jdi": "jadi",
    "lg": "lagi",
    "lgi": "lagi",
    "msh": "masih",
    "msih": "masih",
    "bgmn": "bagaimana",
    "gmn": "bagaimana",
    "knp": "kenapa",
    "kpn": "kapan",
    "dmn": "dimana",
    "kmrn": "kemarin",
    "bsk": "besok",
    "bbrp": "beberapa",
    "sbg": "sebagai",
    "spy": "supaya",
    "agr": "agar",
    "spt": "seperti",
    "kyk": "seperti",
    "thn": "tahun",
    "bln": "bulan",
    "tgl": "tanggal",
    "rek": "rekening",
    "wa": "whatsapp",
    "hoax": "hoaks",
    "hoaxx": "hoaks",
    "fake": "palsu",
    "scam": "penipuan",
    "bansos": "bantuan sosial",
    "pemprov": "pemerintah provinsi",
    "pemkot": "pemerintah kota",
    "pemkab": "pemerintah kabupaten",
    "kemenkes": "kementerian kesehatan",
    "kemkominfo": "kementerian komunikasi",
    "komdigi": "kementerian komunikasi",
    "polri": "kepolisian",
    "tni": "tentara",
}

SOURCE_STOPWORDS = frozenset({
    "kompascom", "detikcom", "antaranews", "turnbackhoax", "mafindo",
    "tribunnews", "liputan", "cnnindonesia", "okezone", "sindonews",
    "antara", "kompas", "detik", "pewarta", "editor", "jakarta",
})

INDONESIAN_STOPWORDS = frozenset({
    "ada", "adalah", "adanya", "adapun", "agak", "agaknya", "agar", "akan",
    "akankah", "akhir", "akhiri", "akhirnya", "aku", "akulah", "amat",
    "amatlah", "anda", "andalah", "antar", "antara", "antaranya", "apa",
    "apaan", "apabila", "apakah", "apalagi", "apatah", "artinya", "asal",
    "asalkan", "atas", "atau", "ataukah", "ataupun", "awal", "awalnya",
    "bagai", "bagaikan", "bagaimana", "bagaimanakah", "bagaimanapun", "bagi",
    "bagian", "bahkan", "bahwa", "bahwasanya", "baik", "bakal", "bakalan",
    "balik", "banyak", "bapak", "baru", "bawah", "beberapa", "begini",
    "beginian", "beginikah", "beginilah", "begitu", "begitukah", "begitulah",
    "begitupun", "bekerja", "belakang", "belakangan", "berada", "berakhir",
    "berakhirlah", "berakhirnya", "berapa", "berapakah", "berapalah",
    "berapapun", "berarti", "berawal", "berbagai", "berdatangan", "beri",
    "berikan", "berikut", "berikutnya", "berjumlah", "berkali", "berkata",
    "berkehendak", "berkeinginan", "berkenaan", "berlainan", "berlalu",
    "berlangsung", "berlebihan", "bermacam", "bermaksud", "bermula",
    "bersama", "bersiap", "bertanya", "berturut", "bertutur", "berujar",
    "berupa", "besar", "betul", "betulkah", "biasa", "biasanya", "bila",
    "bilakah", "bisa", "bisakah", "boleh", "bolehkah", "bolehlah", "buat",
    "bulan", "bung", "cara", "caranya", "cukup", "cukupkah", "cukuplah",
    "cuma", "dahulu", "dalam", "dan", "dapat", "dari", "daripada", "datang",
    "dekat", "demi", "demikian", "demikianlah", "dengan", "depan", "di",
    "dia", "diakhiri", "diakhirinya", "dialah", "diantara", "diantaranya",
    "diberi", "diberikan", "diberikannya", "dibuat", "dibuatnya", "didapat",
    "didatangkan", "digunakan", "diibaratkan", "diibaratkannya", "diingat",
    "diingatkan", "diinginkan", "dijawab", "dijelaskan", "dijelaskannya",
    "dikarenakan", "dikatakan", "dikatakannya", "dikerjakan", "diketahui",
    "diketahuinya", "dikira", "dilakukan", "dilalui", "dilihat", "dimaksud",
    "dimaksudkan", "dimaksudkannya", "dimaksudnya", "diminta", "dimintai",
    "dimisalkan", "dimulai", "dimulailah", "dimulainya", "dimungkinkan",
    "dini", "dipastikan", "diperbuat", "diperbuatnya", "dipergunakan",
    "diperkirakan", "diperlihatkan", "diperlukan", "diperlukannya",
    "dipersoalkan", "dipertanyakan", "dipunyai", "diri", "dirinya",
    "disampaikan", "disebut", "disebutkan", "disebutkannya", "disini",
    "disinilah", "ditambahkan", "ditandaskan", "ditanya", "ditanyai",
    "ditanyakan", "ditegaskan", "ditujukan", "ditunjuk", "ditunjuki",
    "ditunjukkan", "ditunjukkannya", "ditutup", "dituturkan", "dituturkannya",
    "diucapkan", "diucapkannya", "diungkapkan", "dong", "dua", "dulu",
    "empat", "entah", "entahlah", "guna", "gunakan", "hal", "hampir",
    "hanya", "hanyalah", "hari", "harus", "haruslah", "harusnya", "hendak",
    "hendaklah", "hendaknya", "hingga", "ia", "ialah", "ibarat", "ibaratkan",
    "ibaratnya", "ibu", "ikut", "ingat", "ingin", "inginkah", "inginkan",
    "ini", "inikah", "inilah", "itu", "itukah", "itulah", "jadi", "jadilah",
    "jadinya", "jauh", "jawab", "jawaban", "jawabnya", "jelas", "jelaskan",
    "jelaslah", "jelasnya", "jika", "jikalau", "juga", "jumlah", "jumlahnya",
    "justru", "kala", "kalau", "kalaulah", "kalaupun", "kalian", "kami",
    "kamilah", "kamu", "kamulah", "kan", "kapan", "kapankah", "kapanpun",
    "karena", "karenanya", "kasus", "kata", "katakan", "katakanlah", "katanya",
    "ke", "keadaan", "kebetulan", "kecil", "kedua", "keduanya", "keinginan",
    "kelak", "kelihatan", "kelihatannya", "keluar", "kembali", "kemudian",
    "kemungkinan", "kemungkinannya", "kenapa", "kepada", "kepadanya",
    "kesampaian", "keseluruhan", "keseluruhannya", "keterlaluan", "ketika",
    "khususnya", "kini", "kinilah", "kira", "kiranya", "kita", "kitalah",
    "kok", "kurang", "lagi", "lagian", "lah", "lain", "lainnya", "lalu",
    "lama", "lamanya", "lanjut", "lanjutnya", "lebih", "lewat", "lima",
    "luar", "macam", "maka", "makanya", "makin", "malah", "malahan",
    "mampu", "mampukah", "mana", "manakala", "manalagi", "masa", "masalah",
    "masalahnya", "masih", "masihkah", "masing", "mau", "maupun",
    "melainkan", "melakukan", "melalui", "melihat", "melihatnya", "memang",
    "memastikan", "memberi", "memberikan", "membuat", "memerlukan", "memihak",
    "meminta", "memintakan", "memisalkan", "memperbuat", "mempergunakan",
    "memperkirakan", "memperlihatkan", "mempersiapkan", "mempersoalkan",
    "mempertanyakan", "mempunyai", "memulai", "memungkinkan", "menaiki",
    "menambahkan", "menandaskan", "menanti", "menantikan", "menanya",
    "menanyai", "menanyakan", "mendapat", "mendapatkan", "mendatang",
    "mendatangi", "mendatangkan", "menegaskan", "mengakhiri", "mengapa",
    "mengatakan", "mengatakannya", "mengenai", "mengerjakan", "mengetahui",
    "menggunakan", "menghendaki", "mengibaratkan", "mengibaratkannya",
    "mengingat", "mengingatkan", "menginginkan", "mengira", "mengucapkan",
    "mengucapkannya", "mengungkapkan", "menjadi", "menjawab", "menjelaskan",
    "menuju", "menunjuk", "menunjuki", "menunjukkan", "menunjuknya",
    "menurut", "menuturkan", "menyampaikan", "menyatakan", "menyebutkan",
    "menyeluruh", "menyiapkan", "merasa", "mereka", "merekalah", "merupakan",
    "meski", "meskipun", "meyakini", "meyakinkan", "minta", "mirip", "misal",
    "misalkan", "misalnya", "mula", "mulai", "mulailah", "mulanya", "mungkin",
    "mungkinkah", "nah", "naik", "namun", "nanti", "nantinya", "nyaris",
    "nyatanya", "oleh", "olehnya", "pada", "padahal", "padanya", "pak",
    "paling", "panjang", "pantas", "para", "pasti", "pastilah", "penting",
    "pentingnya", "per", "percuma", "perlu", "perlukah", "perlunya",
    "pernah", "persoalan", "pertama", "pertanyaan", "pertanyakan", "pihak",
    "pihaknya", "pukul", "pula", "pun", "punya", "rasa", "rasanya", "rata",
    "rupanya", "saat", "saatnya", "saja", "sajalah", "saling", "sama",
    "sambil", "sampai", "sampaikan", "sana", "sangat", "sangatlah", "satu",
    "saya", "sayalah", "se", "sebab", "sebabnya", "sebagai", "sebagaimana",
    "sebagainya", "sebagian", "sebaik", "sebaiknya", "sebaliknya", "sebanyak",
    "sebegini", "sebegitu", "sebelum", "sebelumnya", "sebenarnya",
    "seberapa", "sebesar", "sebetulnya", "sebisanya", "sebuah", "sebut",
    "sebutlah", "sebutnya", "secara", "secukupnya", "sedang", "sedangkan",
    "sedemikian", "sedikit", "sedikitnya", "seenaknya", "segala", "segalanya",
    "segera", "seharusnya", "sehingga", "seingat", "sejak", "sejauh",
    "sejenak", "sejumlah", "sekadar", "sekadarnya", "sekali", "sekalian",
    "sekaligus", "sekalipun", "sekarang", "sekecil", "seketika", "sekiranya",
    "sekitar", "sekitarnya", "sekurang", "sekurangnya", "sela", "selain",
    "selaku", "selalu", "selama", "selamanya", "selanjutnya", "seluruh",
    "seluruhnya", "semacam", "semakin", "semampu", "semampunya", "semasa",
    "semasih", "semata", "semaunya", "sementara", "semisal", "semisalnya",
    "sempat", "semua", "semuanya", "semula", "sendiri", "sendirian",
    "sendirinya", "seolah", "seorang", "sepanjang", "sepantasnya",
    "sepantasnyalah", "seperlunya", "seperti", "sepertinya", "sepihak",
    "sering", "seringnya", "serta", "serupa", "sesaat", "sesama",
    "sesampai", "sesegera", "sesekali", "seseorang", "sesuatu", "sesuatunya",
    "sesudah", "sesudahnya", "setelah", "setempat", "setengah", "seterusnya",
    "setiap", "setiba", "setibanya", "setidak", "setidaknya", "setinggi",
    "seusai", "sewaktu", "siap", "siapa", "siapakah", "siapapun", "sini",
    "sinilah", "soal", "soalnya", "suatu", "sudah", "sudahkah", "sudahlah",
    "supaya", "tadi", "tadinya", "tahu", "tahun", "tambah", "tambahnya",
    "tampak", "tampaknya", "tandas", "tandasnya", "tanya", "tanyakan",
    "tanyanya", "tapi", "tegas", "tegasnya", "telah", "tempat", "tengah",
    "tentang", "tentu", "tentulah", "tentunya", "tepat", "terakhir",
    "terasa", "terbanyak", "terdahulu", "terdapat", "terdiri", "terhadap",
    "terhadapnya", "teringat", "terjadi", "terjadilah", "terjadinya",
    "terkira", "terlalu", "terlebih", "terlihat", "termasuk", "ternyata",
    "tersampaikan", "tersebut", "tersebutlah", "tertentu", "tertuju",
    "terus", "terutama", "tetap", "tetapi", "tiap", "tiba", "tiga",
    "tinggi", "toh", "tunjuk", "turut", "tutur", "tuturnya", "ucap",
    "ucapnya", "ujar", "ujarnya", "umum", "umumnya", "ungkap", "ungkapnya",
    "untuk", "usah", "usai", "waduh", "wah", "wahai", "waktu", "waktunya",
    "walau", "walaupun", "wong", "yaitu", "yakin", "yakni", "yang"
}) | SOURCE_STOPWORDS

PARTICLES = ("lah", "kah", "tah", "pun")
POSSESSIVES = ("ku", "mu", "nya")
SUFFIXES = ("kan", "an", "i")
PREFIXES = (
    "meng", "meny", "men", "mem", "me",
    "peng", "peny", "pen", "pem", "pe",
    "ber", "ter", "di", "ke", "se"
)


def stem_indonesian_word(word: str) -> str:
    if len(word) <= 4:
        return word

    for p in PARTICLES:
        if word.endswith(p) and len(word) - len(p) >= 4:
            word = word[:-len(p)]
            break

    for p in POSSESSIVES:
        if word.endswith(p) and len(word) - len(p) >= 4:
            word = word[:-len(p)]
            break

    for pref in PREFIXES:
        if word.startswith(pref) and len(word) - len(pref) >= 4:
            word = word[len(pref):]
            break

    for suf in SUFFIXES:
        if word.endswith(suf) and len(word) - len(suf) >= 4:
            word = word[:-len(suf)]
            break

    return word


def clean_indonesian_text(text: str, use_stemming: bool = True) -> str:
    if not isinstance(text, str):
        return ""
    cleaned = text.lower()
    cleaned = URL_PATTERN.sub(" ", cleaned)
    cleaned = HTML_TAG_PATTERN.sub(" ", cleaned)
    cleaned = SOURCE_BOILERPLATE_PATTERN.sub(" ", cleaned)
    cleaned = NUMBER_PATTERN.sub(" ", cleaned)
    cleaned = PUNCTUATION_PATTERN.sub(" ", cleaned)
    cleaned = NON_ALPHA_PATTERN.sub(" ", cleaned)
    cleaned = REPEATED_CHAR_PATTERN.sub(r"\1", cleaned)
    cleaned = WHITESPACE_PATTERN.sub(" ", cleaned).strip()
    if not cleaned:
        return ""

    tokens = []
    for raw_word in cleaned.split():
        word = SLANG_MAP.get(raw_word, raw_word)
        if len(word) <= 1 or word in INDONESIAN_STOPWORDS:
            continue
        if use_stemming:
            word = stem_indonesian_word(word)
        if len(word) > 1 and word not in INDONESIAN_STOPWORDS:
            tokens.append(word)

    return " ".join(tokens)
