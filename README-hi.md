# dsh-nurse-record-check

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[中文](README.md) · [English](README-en.md) · [Español](README-es.md) · [Português](README-pt.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-alpha.1 <0.5.0-0` · Node `>=24.9.0 <25` · ऑफ़लाइन स्थानीय केवल-पठन प्लगइन
<!-- automd:compat -->

<!-- automd:npm-downloads -->
> npm कुल डाउनलोड: **6,847** (2026-10-07 से 2026-12-21, [आधिकारिक API](https://api.npmjs.org/downloads/point/2026-10-07:2026-12-21/dsh-nurse-record-check); npm आधिकारिक गणना, CI/मिरर/बॉट सहित)
<!-- /automd:npm-downloads -->

## अवलोकन

`dsh-nurse-record-check` नर्सिंग विभागों और हेड नर्सों के लिए एक ऑफ़लाइन, स्थानीय केवल-पठन DeepSeek Harness (DSH) प्लगइन है। यह संरचित इनपेशेंट नर्सिंग एक्सपोर्ट (JSON या YAML में `records`, `orders`, `assessments` और `episode`) पढ़ता है और नर्स हस्ताक्षर व आईडी, 24-घंटे टाइमस्टैम्प पार्सिंग, मिनट-सटीक बचाव टाइमस्टैम्प और बचाव-पश्चात 6-घंटे दस्तावेज़ीकरण सीमा, अस्थायी-आदेश निष्पादन व रद्दीकरण हस्ताक्षर, गिरने/प्रेशर-इंजरी जोखिम मूल्यांकन प्रतिधारण और स्तरीकृत देखभाल राउंडिंग अंतराल के लिए `rules/nurse-record.yaml` के `NR-001` से `NR-012` नियमों का मूल्यांकन करता है।

![dsh-nurse-record-check tool card screenshot](docs/assets/dsh-nurse-record-check-tool-card-2026-12-14.png)

## त्वरित आरंभ

1. DSH में प्लगइन इंस्टॉल और सक्षम करें:

```bash
dsh plugin --profile <name> add dsh-nurse-record-check
```

2. चैट में बंडल किया गया क्विकस्टार्ट नमूना (`samples/quickstart/input/NR-001-unsafe.yaml`) चलाएँ:

```text
Run this check with the bundled sample and tell me how many issues were found and their severity levels.
```

3. रिपॉज़िटरी डायरेक्टरी से ऑफ़लाइन अपेक्षित आउटपुट पुनरुत्पादित करने के लिए:

```bash
pnpm run build && node samples/quickstart/run.mjs --check
```

अपेक्षित सारांश: `nurse_record_check: 3 issue(s) — error 1, warn 2, info 0`, `skipped: 9` (पूर्ण आउटपुट `samples/quickstart/expected/result.json` में)।

![Quickstart screenshot](docs/assets/quickstart.png)

## मुख्य क्षमताएँ

- **चार नर्सिंग डेटा धाराओं पर 12 नियम (`NR-001`–`NR-012`)**: ट्रेस करने योग्य नर्स आईडी/टाइमस्टैम्प (`NR-001`), 24-घंटे तिथि/समय पार्सिंग (`NR-002`), मिनट-सटीक बचाव समय और 6-घंटे दस्तावेज़ीकरण विंडो (`NR-003`, `NR-004`), अस्थायी-आदेश निष्पादन/रद्दीकरण हस्ताक्षर व क्रम (`NR-005`–`NR-007`), गिरने/प्रेशर-इंजरी जोखिम मूल्यांकन (`NR-009`), घटना-पूर्व-रिकॉर्ड कालक्रम (`NR-010`) और देखभाल-स्तरीय राउंडिंग अंतराल (`NR-011`) की जाँच करता है।
- **कोई गढ़ी हुई संस्थागत सीमा नहीं (`NR-008`, `NR-012`)**: प्रारंभिक नर्सिंग मूल्यांकन समय-सीमा (`maxAfterAdmission`) और चार्टिंग अंतराल (`intervalHours`) अस्पताल द्वारा कॉन्फ़िगर किए जाने तक खाली रहते हैं और `skipped` में दर्ज होते हैं।
- **8-दस्तावेज़ शब्दशः उद्धरण आधार**: `卫医政发〔2010〕11号`, `国卫办医发〔2017〕8号`, `国卫医发〔2018〕8号` और `WS/T 431—2023` सहित NHC/MOH विनियमों पर आधारित, लोड-टाइम गंभीरता सीमाओं के साथ।
- **शुद्ध-फ़ंक्शन चेकर कोर**: `src/check.ts` शून्य I/O, क्लॉक रीड या मॉडल कॉल करता है, जिससे पार्स `warnings` के साथ पुनरुत्पादनीय आउटपुट मिलता है।
- **शून्य दुष्प्रभाव**: पूर्णतः ऑफ़लाइन और केवल-पठन; स्रोत एक्सपोर्ट कभी नहीं बदलते।

## कार्यप्रणाली

![dsh-nurse-record-check workflow diagram](docs/assets/dsh-nurse-record-check-flow-v5-light.svg)

प्लगइन एकल टूल `nurse_record_check` पंजीकृत करता है। यह JSON या YAML इनपेशेंट नर्सिंग एक्सपोर्ट (`records`, `orders`, `assessments`, `episode`) लोड करता है, `rules/nurse-record.yaml` के सभी 12 नियमों का मूल्यांकन करता है और संरचित `issues` (`ruleId`, `severity`, `locator`, `found`, `expected`, `basis`), कारण सहित `skipped` और पार्स `warnings` लौटाता है।

## कमांड, टूल और UI

| टूल | उद्देश्य | प्रमुख पैरामीटर |
|---|---|---|
| `nurse_record_check` | इनपेशेंट नर्सिंग रिकॉर्ड, आदेश और मूल्यांकन पर `NR-001`–`NR-012` जाँच चलाएँ | `file`, `material` |

सभी प्लगइन कुंजियों, 12-नियम तालिका, 8 उद्धृत मानकों और पूर्ण YAML इनपुट स्कीमा के लिए [docs/configuration.md](docs/configuration.md) देखें। प्लगइन कस्टम UI पैनल या स्लैश कमांड जोड़े बिना मानक DSH टूल कार्ड के माध्यम से रेंडर होता है।

## कॉन्फ़िगरेशन

सभी 5 प्लगइन कुंजियाँ (`rulesFile`, `disabledRules`, `onlyRules`, `skipNotes`, `timeoutMs`) `cordis.yml` / प्रोफ़ाइल पैच में कॉन्फ़िगर की जा सकती हैं। नियम-स्तरीय सीमाएँ (`NR-004` `maxHours`, `NR-008` `maxAfterAdmission`, `NR-012` `intervalHours`) `rules/nurse-record.yaml` में `params` के तहत संग्रहीत होती हैं। पूर्ण विवरण [docs/configuration.md](docs/configuration.md) में हैं।

## सुरक्षा सीमाएँ, अनुमतियाँ और ज्ञात सीमाएँ

- **अनुमतियाँ**: केवल उपयोगकर्ता-निर्दिष्ट स्थानीय एक्सपोर्ट पढ़ता है (`writes: []`, `network: false`, `external: []`)। कोई नेटवर्क अनुरोध, मॉडल कॉल या डिस्क लेखन नहीं।
- **नैदानिक और QC सीमा**: केवल उद्धृत खंडों के विरुद्ध शाब्दिक विसंगतियाँ दिखाता है; नैदानिक उपयुक्तता का निर्णय, नर्सिंग स्कोरकार्ड या विभाग समीक्षा का विकल्प नहीं बनता।
- **स्पष्ट दायरा विभाजन**: केवल इनपेशेंट नर्सिंग रिकॉर्ड कवर करता है; मेडिकल-रिकॉर्ड फ्रंट पेज के लिए [dsh-medrec-qc](https://github.com/PerryLink/dsh-medrec-qc) और ICD कोडिंग नियमों के लिए [dsh-icd-rule-check](https://github.com/PerryLink/dsh-icd-rule-check) का उपयोग करें।
- **इनपुट प्रारूप सीमा**: बाइनरी `.docx` और `.xlsx` फ़ाइलें सीधे पार्स नहीं होतीं; पहले संरचित JSON या YAML में निर्यात करें।

## संगतता

- **DeepSeek Harness**: `>=0.4.0-alpha.1 <0.5.0-0`
- **Node.js**: `>=24.9.0 <25`
- **पैकेज प्रबंधक**: `pnpm@11.7.0`
- **रनटाइम**: Windows, macOS और Linux पर पूर्णतः ऑफ़लाइन स्थानीय निष्पादन

## एक्सटेंशन और उन्नत उपयोग

- **अस्पताल मूल्यांकन और चार्टिंग नीतियाँ कॉन्फ़िगर करें**: `rules/nurse-record.yaml` कॉपी करें, `NR-008` के लिए `maxAfterAdmission` व `NR-012` के लिए `intervalHours` सेट करें और `rulesFile` को अपडेटेड फ़ाइल पर इंगित करें।
- **केंद्रित नियम सबसेट**: वार्ड के अनुसार जाँच अनुकूलित करने के लिए प्रोफ़ाइल पैच में `onlyRules: [NR-001, NR-002, NR-003, NR-004, NR-005]` या `disabledRules` का उपयोग करें।

## अक्सर पूछे जाने वाले प्रश्न

**प्र: `NR-008`, `NR-011` या `NR-012` `skipped` में क्यों दिखते हैं?**
उ: `NR-008` और `NR-012` अस्पताल द्वारा कॉन्फ़िगर किए जाने तक खाली सीमाओं के साथ आते हैं; `NR-011` विशेष देखभाल (जिसका निश्चित अंतराल नहीं है) या दो से कम `rounds` प्रविष्टियों वाले डेटासेट को स्किप करता है।

**प्र: क्या अपार्स करने योग्य टाइमस्टैम्प से क्रमिक समय-सीमा त्रुटियाँ आती हैं?**
उ: नहीं। `NR-002` अपार्स करने योग्य मान को चिह्नित करता है और दोहरे शोर को रोकने के लिए उसे आगे की समय तुलनाओं से बाहर रखता है।

**प्र: क्या `NR-005` दीर्घकालिक आदेशों पर लागू होता है?**
उ: नहीं। `NR-005` केवल `temporary` आदेशों की जाँच करता है और निष्पादन-पश्चात हस्ताक्षर विंडो लागू नहीं करता।

## पारिस्थितिकी तंत्र और इंटरऑपरेबिलिटी

`dsh-nurse-record-check` PerryLink DeepSeek Harness प्लगइन परिवार (99 Apache-2.0 प्लगइन) का हिस्सा है और इनपेशेंट दस्तावेज़ीकरण QC के लिए [dsh-medrec-qc](https://github.com/PerryLink/dsh-medrec-qc) व [dsh-icd-rule-check](https://github.com/PerryLink/dsh-icd-rule-check) के साथ जुड़ता है। पूर्ण कैटलॉग [docs/family.md](docs/family.md) में देखें।

## विकास और लाइसेंस

```bash
pnpm install
pnpm run build
pnpm run check
```

`pnpm run check` `typecheck`, `test`, `check:citations`, `check:readmes`, `verify:self-contained` और `check:lockfile` चलाता है। अधिक विवरण के लिए [TROUBLESHOOTING.md](TROUBLESHOOTING.md), [CHANGELOG.md](CHANGELOG.md) और [SECURITY.md](SECURITY.md) देखें। [Apache-2.0](LICENSE) के तहत लाइसेंस प्राप्त।

<!-- automd:footer -->
© PerryLink · [Apache-2.0](LICENSE)
<!-- automd:footer -->
