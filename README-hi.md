# dsh-nurse-record-check

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · अक्ष 1 निष्पादन अलगाव: Plugin Local-Only (कोई बाहरी नेटवर्क कॉल नहीं) · अक्ष 2 एंड-टू-एंड डेटा सीमा: `Egress: Unknown (Host-Managed)` (`E2E-Airgapped` गारंटी नहीं, होस्ट मॉडल एंडपॉइंट पर निर्भर)

## परिचय

`dsh-nurse-record-check` नर्सिंग विभागों और वार्ड प्रमुख नर्सों के लिए एक ऑफ़लाइन, स्थानीय रीड-ओनली DeepSeek Harness (DSH) प्लगइन है। यह एक इनपेशेंट प्रकरण के संरचित निर्यात (`records`, `orders`, `assessments`, `episode` — JSON/YAML) को पढ़ता है और `rules/nurse-record.yaml` (`NR-001`–`NR-012`) के आधार पर हस्ताक्षर व स्टाफ आईडी, 24-घंटे टाइमस्टैम्प प्रारूप, रेस्क्यू रिकॉर्ड की मिनट-स्तरीय सटीकता व 6-घंटे की补记 सीमा, अस्थायी ऑर्डर निष्पादन/रद्दीकरण हस्ताक्षर, फ़ॉल/प्रेशर-इंजरी जोखिम मूल्यांकन प्रपत्र और स्तरीय नर्सिंग राउंड अंतराल की जांच कर उद्धृत प्रावधानों सहित समीक्षा योग्य अंतर सूची देता है।

![dsh-nurse-record-check टूल कार्ड](docs/assets/dsh-nurse-record-check-tool-card-2026-12-14.png)

## त्वरित शुरुआत

1. DSH में प्लगइन इंस्टॉल और सक्षम करें:

```bash
dsh plugin --profile <name> add dsh-nurse-record-check
```

2. चैट में बंडल किए गए नमूने (`samples/quickstart/input/NR-001-unsafe.yaml`) के साथ चलाएं:

```text
Run this check with the bundled sample and tell me how many issues were found and their severity levels.
```

3. स्थानीय रिपॉजिटरी में अपेक्षित परिणाम ऑफ़लाइन सत्यापित करने के लिए:

```bash
pnpm run build && node samples/quickstart/run.mjs --check
```

अपेक्षित सारांश: `nurse_record_check: 3 issue(s) — error 1, warn 2, info 0`, `skipped: 9` (पूरा आउटपुट `samples/quickstart/expected/result.json` में देखें)।

![त्वरित शुरुआत स्क्रीनशॉट](docs/assets/quickstart.png)

## मुख्य क्षमताएं

- **चार नर्सिंग डेटा धाराओं पर 12 नियम (`NR-001`–`NR-012`)**: नर्स हस्ताक्षर और आईडी (`NR-001`), 24-घंटे समय पार्सिंग (`NR-002`), रेस्क्यू समय की मिनट सटीकता और 6-घंटे की दस्तावेज़ीकरण सीमा (`NR-003`, `NR-004`), अस्थायी ऑर्डर निष्पादन/रद्दीकरण हस्ताक्षर और क्रम (`NR-005`–`NR-007`), जोखिम मूल्यांकन प्रपत्र (`NR-009`), घटना-बनाम-रिकॉर्ड क्रम (`NR-010`) और स्तरीय देखभाल राउंड अंतराल (`NR-011`)।
- **अस्पताल नीतियों का कोई मनमाना अनुमान नहीं (`NR-008`, `NR-012`)**: प्रारंभिक नर्सिंग मूल्यांकन समयसीमा (`maxAfterAdmission`) और रिकॉर्डिंग आवृत्ति (`intervalHours`) डिफ़ॉल्ट रूप से खाली रहते हैं और `skipped` में जाते हैं, ताकि चिकित्सक के 24-घंटे प्रवेश नोट नियम को नर्सिंग मूल्यांकन पर गलत लागू न किया जाए।
- **8 सार्वजनिक मानकों का शब्दशः उद्धरण आधार**: `卫医政发〔2010〕11号`, `国卫办医发〔2017〕8号`, `国卫医发〔2018〕8号` और `WS/T 431—2023` सहित 8 सार्वजनिक दस्तावेज़ों का लोड-टाइम सत्यापन।
- **शुद्ध-फ़ंक्शन जांच कोर**: `src/check.ts` बिना I/O, घड़ी या मॉडल कॉल के पुनरुत्पादनीय परिणाम और पार्स `warnings` देता है।
- **शून्य साइड-इफ़ेक्ट रीड-ओनली निष्पादन**: कोई नेटवर्क कॉल नहीं, स्रोत फ़ाइल में कोई परिवर्तन नहीं, डिस्क पर कोई कॉपी नहीं।

## कार्यप्रणाली

![dsh-nurse-record-check कार्यप्रवाह आरेख](docs/assets/dsh-nurse-record-check-flow-v5-light.svg)

प्लगइन एक टूल `nurse_record_check` पंजीकृत करता है। यह JSON/YAML इनपेशेंट नर्सिंग निर्यात (`records`, `orders`, `assessments`, `episode`) पढ़ता है, `rules/nurse-record.yaml` के 12 नियम चलाता है, और संरचित `issues` (`ruleId`, `severity`, `locator`, `found`, `expected`, `basis`), `skipped` कारण व `warnings` लौटाता है।

## कमांड, टूल और UI

| टूल | उद्देश्य | मुख्य पैरामीटर |
|---|---|---|
| `nurse_record_check` | इनपेशेंट नर्सिंग रिकॉर्ड, ऑर्डर और मूल्यांकन पर `NR-001`–`NR-012` चलाएं | `file`, `material` |

सभी कॉन्फ़िगरेशन कुंजियां, 12 नियमों की तालिका, 8 संदर्भ मानक और इनपुट स्कीमा [docs/configuration.md](docs/configuration.md) में देखें। परिणाम मानक DSH टूल कार्ड में दिखते हैं।

## कॉन्फ़िगरेशन

सभी 5 प्लगइन कॉन्फ़िगरेशन कुंजियां (`rulesFile`, `disabledRules`, `onlyRules`, `skipNotes`, `timeoutMs`) `cordis.yml` या profile patch में सेट की जा सकती हैं। नियम-स्तरीय सीमाएं (`NR-004` के लिए `maxHours`, `NR-008` के लिए `maxAfterAdmission`, `NR-012` के लिए `intervalHours`) `rules/nurse-record.yaml` के `params` में रखी जाती हैं। विवरण [docs/configuration.md](docs/configuration.md) में देखें।

## सुरक्षा सीमाएं, अनुमतियां और ज्ञात सीमाएं

- **अनुमतियां**: केवल उपयोगकर्ता द्वारा निर्दिष्ट स्थानीय फ़ाइलें पढ़ता है (`writes: []`, `network: false`, `external: []`)।
- **क्लिनिकल और गुणवत्ता नियंत्रण सीमा**: केवल उद्धृत प्रावधानों के साथ शाब्दिक अंतर दिखाता है; यह क्लिनिकल उपयुक्तता का निर्णय नहीं करता, नर्सिंग स्कोरकार्ड नहीं है और मानव समीक्षा का विकल्प नहीं है। आउटपुट में अनिवार्य अस्वीकरण शामिल रहता है।
- **स्पष्ट कार्य विभाजन**: केवल इनपेशेंट नर्सिंग रिकॉर्ड के लिए है; मेडिकल रिकॉर्ड फ्रंट पेज के लिए `dsh-medrec-qc` और ICD कोडिंग नियमों के लिए `dsh-icd-rule-check` का उपयोग करें।
- **इनपुट प्रारूप सीमा**: `.docx` / `.xlsx` बाइनरी फ़ाइलें सीधे पार्स नहीं होतीं; पहले संरचित JSON या YAML में बदलें।

## संगतता

- **DeepSeek Harness**: `>=0.4.0-rc.1 <0.5.0-0`
- **Node.js**: `^24.22.3 || >=26.13.1`
- **पैकेज मैनेजर**: `pnpm@11.28.5`
- **रनटाइम**: Windows / macOS / Linux पर पूर्णतः ऑफ़लाइन स्थानीय निष्पादन

## विस्तार और उन्नत उपयोग

- **अस्पताल नीतियां कॉन्फ़िगर करें**: `rules/nurse-record.yaml` की प्रतिलिपि बनाएं, `params` में `NR-008` के लिए `maxAfterAdmission` और `NR-012` के लिए `intervalHours` सेट करें, और `rulesFile` से लोड करें।
- **नियम उपसमूह चुनें**: वार्ड के अनुसार जांच सीमित करने के लिए `onlyRules: [NR-001, NR-002, NR-003, NR-004, NR-005]` या `disabledRules` का उपयोग करें।

## FAQ

**Q: `NR-008`, `NR-011` या `NR-012` कभी-कभी `skipped` में क्यों दिखते हैं?**
A: `NR-008` और `NR-012` तब तक `skipped` रहते हैं जब तक अस्पताल उनकी सीमाएं कॉन्फ़िगर न करे; `NR-011` स्पेशल-लेवल केयर या दो से कम `rounds` प्रविष्टियों पर `skipped` होता है।

**Q: क्या अपार्स योग्य टाइमस्टैम्प से अतिरिक्त समयसीमा त्रुटियां ट्रिगर होती हैं?**
A: नहीं। `NR-002` पहले उस मान को चिह्नित करता है और उस रिकॉर्ड को आगे की समयसीमा तुलनाओं से बाहर रखता है।

**Q: क्या `NR-005` दीर्घकालिक ऑर्डर पर लागू होता है?**
A: नहीं। `NR-005` केवल अस्थायी (`temporary`) ऑर्डर पर लागू होता है और निष्पादन के बाद हस्ताक्षर की समयसीमा नहीं थोपता।

## इकोसिस्टम और अंतरसंचालनीयता

`dsh-nurse-record-check` PerryLink DeepSeek Harness प्लगइन परिवार का हिस्सा है और `dsh-medrec-qc` व `dsh-icd-rule-check` के साथ मेडिकल दस्तावेज़ QC टूलचेन बनाता है। पूरा कैटलॉग [docs/family.md](docs/family.md) में देखें।

## विकास और लाइसेंस

```bash
pnpm install
pnpm run build
pnpm run check
```

`pnpm run check` क्रमशः `typecheck`, `test`, `check:citations`, `check:readmes`, `verify:self-contained` और `check:lockfile` चलाता है। अधिक जानकारी के लिए [TROUBLESHOOTING.md](TROUBLESHOOTING.md), [CHANGELOG.md](CHANGELOG.md) और [SECURITY.md](SECURITY.md) देखें। [Apache-2.0](LICENSE) लाइसेंस के तहत जारी।
