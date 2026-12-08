import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sprout,
  Bot,
  User,
  Send,
  ArrowLeft,
  Camera,
  Calculator,
  Calendar,
  Wallet,
  BarChart3,
  CloudSun,
  Droplets,
  Wind,
  CloudRain,
  ChevronRight,
  X,
  Info,
  FlaskConical,
  Lightbulb,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

const INITIAL_MESSAGES = [
  {
    id: 1,
    sender: 'user',
    text: 'माझ्या सोयाबीन पिकाला पानांवर पिवळे डाग दिसत आहेत, काय करावे?',
    time: '10:24 AM',
  },
  {
    id: 2,
    sender: 'bot',
    title: 'ही लक्षणे “सोयाबीन पान डाग रोग (Soybean Leaf Spot)” ची असू शकतात.',
    symptoms: [
      'पानांवर पिवळे किंवा तपकिरी गोल/अनियमित डाग.',
      'गंभीर अवस्थेत पाने गळू शकतात.',
    ],
    remedy: [
      'प्रोपिकोनाझोल 25% EC @ 1 मि.ली./लिटर पाण्यात मिसळून फवारणी करा.',
      '10-12 दिवसांनी गरज असल्यास दुसरी फवारणी करा.',
      'रोगग्रस्त पाने शेतातून काढून नष्ट करा.',
    ],
    advice: [
      'संतुलित खत व्यवस्थापन करा (NPK 19:19:19).',
      'पिकात हवा खेळती राहील असे अंतर ठेवा.',
    ],
    time: '10:24 AM',
  },
];

export default function SathiHelper() {
  const navigate = useNavigate();
  const { addToast } = useAppStore();

  const [selectedCrop, setSelectedCrop] = useState('Soybean');
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [input, setInput] = useState('');
  const [showCalc, setShowCalc] = useState(false);
  const [acres, setAcres] = useState(2);

  const handleSend = (customPrompt) => {
    const text = (customPrompt || input).trim();
    if (!text) return;

    const nowTime = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    const userMsg = { id: Date.now(), sender: 'user', text, time: nowTime };

    // Offline smart crop response generator
    const lower = text.toLowerCase();
    let botReply = {
      id: Date.now() + 1,
      sender: 'bot',
      title: `${selectedCrop} पिकासाठी SATHI तज्ज्ञ सल्ला:`,
      symptoms: [`तुमचा प्रश्न: "${text}"`],
      remedy: [
        `${selectedCrop} साठी शिफारस: संतुलित NPK 19:19:19 (2 किलो/एकर) फवारणी करा.`,
        'कीड नियंत्रणासाठी आवश्यकतेनुसार Confidor किंवा Coragen वापरा.',
      ],
      advice: [
        'फवारणी सकाळी किंवा संध्याकाळी करा.',
        'माती परीक्षणानुसार युरिया व डीएपी मात्रा द्या.',
      ],
      time: nowTime,
    };

    if (lower.includes('खत') || lower.includes('fertilizer')) {
      botReply = {
        ...botReply,
        title: `${selectedCrop} पिकासाठी खत व्यवस्थापन सल्ला:`,
        symptoms: ['वाढीच्या अवस्थेनुसार संतुलित अन्नद्रव्ये आवश्यक असतात.'],
        remedy: [
          'पेरणीच्या वेळी: DAP 50 kg + MOP 25 kg प्रति एकर.',
          '25-30 दिवसांनी: युरिया 25 kg प्रति एकर + सूक्ष्म अन्नद्रव्ये.',
        ],
      };
    } else if (lower.includes('हवामान') || lower.includes('weather')) {
      botReply = {
        ...botReply,
        title: 'भडगाव हवामान आधारित सल्ला (28°C, ढगाळ):',
        symptoms: ['आर्द्रता 68% असल्यामुळे बुरशीजन्य रोगांची शक्यता वाढते.'],
        remedy: [
          'पाऊस 0% असल्याने आज फवारणीसाठी योग्य हवामान आहे.',
          'प्रतिबंधात्मक उपाय म्हणून Antracol 2g/लीटर फवारणी करा.',
        ],
      };
    }

    setMessages((prev) => [...prev, userMsg, botReply]);
    if (!customPrompt) setInput('');
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={() => navigate('/sathi')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#1B5E32] mb-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to SATHI Management</span>
          </button>
          <div className="flex items-center gap-2.5">
            <Sprout className="w-6 h-6 text-[#1B5E32]" />
            <h1 className="text-2xl font-extrabold text-[#112A1B] tracking-tight">
              SATHI - AI Farming Assistant
            </h1>
            <span className="px-2.5 py-0.5 rounded-md bg-emerald-100 text-[#1B5E32] text-xs font-bold">
              Beta
            </span>
          </div>
          <p className="text-xs text-slate-600 font-medium">
            Your intelligent farming companion for crop guidance, disease diagnosis, and expert advice.
          </p>
        </div>

        <button
          type="button"
          onClick={() => addToast('Select a crop or click any quick prompt in Marathi/English!')}
          className="px-4 py-2 bg-white hover:bg-emerald-50 border border-[#D7E4DB] rounded-xl text-xs font-bold text-slate-800 cursor-pointer"
        >
          How to Use SATHI
        </button>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Chat Area */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-[#DCE8DF] shadow-2xs flex flex-col h-[600px] overflow-hidden">
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#FAFCFA]">
            {/* Welcome Card */}
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-full bg-emerald-100 text-[#1B5E32] flex items-center justify-center shrink-0">
                <Bot className="w-5 h-5" />
              </div>
              <div className="bg-white border border-[#DCE8DF] rounded-2xl p-4 shadow-2xs max-w-2xl space-y-3 text-xs">
                <div className="font-extrabold text-sm text-[#112A1B]">
                  नमस्कार! मी SATHI आहे 👋
                </div>
                <p className="text-slate-700">
                  मी तुम्हाला पीक सल्ला, रोग ओळख, खत व्यवस्थापन, कीड नियंत्रण आणि इतर शेतीविषयक माहितीसाठी मदत करू शकतो.
                </p>
                <div className="text-slate-600 font-semibold">तुम्ही मला खालीलप्रमाणे प्रश्न विचारू शकता:</div>
                <div className="flex flex-wrap gap-2">
                  {[
                    'पिकाचा रोग ओळख',
                    'खताचे प्रमाण',
                    'कीड नियंत्रण',
                    'पेरणीचा योग्य कालावधी',
                    'अपेक्षित उत्पादन',
                    'हवामान सल्ला',
                  ].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => handleSend(chip)}
                      className="px-3 py-1.5 rounded-lg border border-[#D7E4DB] bg-[#F7FCF8] hover:bg-emerald-100 text-[#112A1B] font-semibold text-xs cursor-pointer transition-colors"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Messages */}
            {messages.map((m) =>
              m.sender === 'user' ? (
                <div key={m.id} className="flex items-start justify-end gap-2.5">
                  <div className="text-right">
                    <div className="bg-[#DCF2E1] border border-[#BFE2C6] text-[#112A1B] px-4 py-2.5 rounded-2xl rounded-tr-xs text-xs font-medium max-w-lg">
                      {m.text}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-1">{m.time}</div>
                  </div>
                  <div className="w-8 h-8 rounded-full bg-emerald-50 border border-emerald-200 text-[#1B5E32] flex items-center justify-center shrink-0">
                    <User className="w-4 h-4" />
                  </div>
                </div>
              ) : (
                <div key={m.id} className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-full bg-emerald-100 text-[#1B5E32] flex items-center justify-center shrink-0">
                    <Bot className="w-5 h-5" />
                  </div>
                  <div className="bg-white border border-[#DCE8DF] rounded-2xl p-4 shadow-2xs max-w-2xl space-y-2.5 text-xs">
                    <div className="font-bold text-slate-900">{m.title}</div>

                    <div className="bg-slate-50 border border-slate-100 rounded-xl p-2.5 space-y-1">
                      <div className="font-bold text-slate-800 flex items-center gap-1.5">
                        <Info className="w-3.5 h-3.5 text-[#1B5E32]" />
                        <span>रोगाची लक्षणे / माहिती:</span>
                      </div>
                      <ul className="list-disc list-inside text-slate-700 space-y-0.5">
                        {m.symptoms.map((s, idx) => (
                          <li key={idx}>{s}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="bg-[#EEF8F0] border border-[#D3EAD8] rounded-xl p-2.5 space-y-1">
                      <div className="font-bold text-[#1B5E32] flex items-center gap-1.5">
                        <FlaskConical className="w-3.5 h-3.5" />
                        <span>उपाय:</span>
                      </div>
                      <ul className="list-disc list-inside text-slate-800 space-y-0.5">
                        {m.remedy.map((r, idx) => (
                          <li key={idx}>{r}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="bg-blue-50 border border-blue-100 rounded-xl p-2.5 space-y-1">
                      <div className="font-bold text-blue-900 flex items-center gap-1.5">
                        <Lightbulb className="w-3.5 h-3.5 text-blue-600" />
                        <span>अतिरिक्त सल्ला:</span>
                      </div>
                      <ul className="list-disc list-inside text-slate-700 space-y-0.5">
                        {m.advice.map((a, idx) => (
                          <li key={idx}>{a}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )
            )}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-3 border-t border-[#DCE8DF] bg-white flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="तुमचा प्रश्न येथे लिहा... (उदा. माझ्या गव्हाला कोणता रोग आहे?)"
              className="flex-1 px-4 py-2.5 border border-[#D7E4DB] rounded-xl text-xs focus:outline-none focus:border-[#1B5E32]"
            />
            <button
              type="submit"
              className="px-4 py-2.5 bg-[#1B5E32] hover:bg-[#144726] text-white rounded-xl cursor-pointer flex items-center justify-center"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>

        {/* Right Sidebar Tools */}
        <div className="lg:col-span-4 space-y-3.5">
          {/* Select Crop */}
          <div className="bg-white rounded-xl border border-[#DCE8DF] p-4 shadow-2xs text-xs space-y-2">
            <div className="font-bold text-slate-800 flex items-center gap-1.5">
              <Sprout className="w-4 h-4 text-[#1B5E32]" />
              <span>Select Crop (Optional)</span>
            </div>
            <select
              value={selectedCrop}
              onChange={(e) => setSelectedCrop(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-semibold"
            >
              <option value="Soybean">Soybean (सोयाबीन)</option>
              <option value="Cotton">Cotton (कापूस)</option>
              <option value="Wheat">Wheat (गहू)</option>
              <option value="Bajra">Bajra (बाजरी)</option>
              <option value="Onion">Onion (कांदा)</option>
            </select>
          </div>

          {/* Quick Tools */}
          <div className="bg-white rounded-xl border border-[#DCE8DF] p-4 shadow-2xs text-xs space-y-2">
            <div className="font-bold text-sm text-[#112A1B] mb-1">Quick Tools</div>
            {[
              { label: 'रोग ओळख (Disease Check)', icon: Camera, action: () => handleSend('पिकाचा रोग ओळख') },
              { label: 'खत गणना (Fertilizer Calculator)', icon: Calculator, action: () => setShowCalc(true) },
              { label: 'पीक दिनदर्शिका (Crop Calendar)', icon: Calendar, action: () => handleSend('पेरणीचा योग्य कालावधी') },
              { label: 'उत्पादन खर्च अंदाज (Cost Est.)', icon: Wallet, action: () => handleSend('खताचे प्रमाण') },
              { label: 'अपेक्षित उत्पादन (Yield Est.)', icon: BarChart3, action: () => handleSend('अपेक्षित उत्पादन') },
            ].map((tool) => {
              const Icon = tool.icon;
              return (
                <button
                  key={tool.label}
                  type="button"
                  onClick={tool.action}
                  className="w-full py-2 px-3 border border-[#E2ECE5] hover:bg-emerald-50 rounded-xl flex items-center justify-between text-slate-800 font-semibold cursor-pointer transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <Icon className="w-4 h-4 text-[#1B5E32]" />
                    <span>{tool.label}</span>
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                </button>
              );
            })}
          </div>

          {/* Weather Widget */}
          <div className="bg-gradient-to-br from-[#F4FAF5] to-[#DFF1E3] rounded-xl border border-[#C6E6CE] p-4 shadow-2xs text-xs">
            <div className="font-bold text-[#112A1B] flex items-center gap-1.5 mb-2">
              <CloudSun className="w-4 h-4 text-amber-500" />
              <span>आजचे हवामान - भडगाव</span>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-3xl font-extrabold text-[#112A1B]">28°C</div>
                <div className="text-slate-600 font-medium">ढगाळ आकाश</div>
              </div>
              <div className="space-y-1 text-slate-700">
                <div className="flex items-center gap-1.5">
                  <Droplets className="w-3.5 h-3.5 text-blue-600" />
                  <span>आर्द्रता: 68%</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Wind className="w-3.5 h-3.5 text-teal-600" />
                  <span>वारा: 12 km/h</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CloudRain className="w-3.5 h-3.5 text-indigo-600" />
                  <span>पाऊस: 0%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Fertilizer Calculator Modal (full screen sheet on mobile) */}
      {showCalc && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full h-full sm:h-auto sm:max-w-sm sm:rounded-2xl border border-[#DCE8DF] shadow-2xl overflow-hidden flex flex-col">
            <div className="bg-[#1B5E32] text-white px-4 py-3 flex items-center justify-between">
              <span className="font-bold text-sm">Fertilizer Calculator ({selectedCrop})</span>
              <button type="button" onClick={() => setShowCalc(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Farm Area (Acres)</label>
                <input
                  type="number"
                  min="0.5"
                  step="0.5"
                  value={acres}
                  onChange={(e) => setAcres(Number(e.target.value) || 1)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-bold"
                />
              </div>
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 space-y-1.5">
                <div className="font-bold text-[#1B5E32]">Recommended Dose for {acres} Acres:</div>
                <div className="flex justify-between">
                  <span>DAP (50 kg Bag)</span>
                  <strong>{Math.ceil(acres * 1)} Bags</strong>
                </div>
                <div className="flex justify-between">
                  <span>Urea (45 kg Bag)</span>
                  <strong>{Math.ceil(acres * 0.6)} Bags</strong>
                </div>
                <div className="flex justify-between">
                  <span>MOP (50 kg Bag)</span>
                  <strong>{Math.ceil(acres * 0.5)} Bags</strong>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCalc(false)}
                className="w-full py-2 bg-[#1B5E32] text-white rounded-lg font-bold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
