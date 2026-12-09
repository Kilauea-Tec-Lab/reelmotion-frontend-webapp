import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Cookies from "js-cookie";
import { CreditCard, DollarSign, Wallet, Loader2, Search, ChevronDown, Check, X } from "lucide-react";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  CardNumberElement,
  CardExpiryElement,
  CardCvcElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import { useI18n } from "../i18n/i18n-context";
import { getBillingInfo } from "./functions";
import { BTN_GLOW, CARD_GLASS, fieldClass } from "../ui/tokens";

const AMOUNT_PRESETS = [10, 25, 50, 100];
import OdeleiteCheckout, { ODELEITE_MAX_USD } from "./odeleite-checkout";

// Stripe initialization
const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY);

const COUNTRIES = [
  { code: "GB", name: "United Kingdom", flag: "🇬🇧" },
  { code: "AF", name: "Afghanistan", flag: "🇦🇫" },
  { code: "AL", name: "Albania", flag: "🇦🇱" },
  { code: "DZ", name: "Algeria", flag: "🇩🇿" },
  { code: "AD", name: "Andorra", flag: "🇦🇩" },
  { code: "AO", name: "Angola", flag: "🇦🇴" },
  { code: "AG", name: "Antigua & Barbuda", flag: "🇦🇬" },
  { code: "AR", name: "Argentina", flag: "🇦🇷" },
  { code: "AM", name: "Armenia", flag: "🇦🇲" },
  { code: "AU", name: "Australia", flag: "🇦🇺" },
  { code: "AT", name: "Austria", flag: "🇦🇹" },
  { code: "AZ", name: "Azerbaijan", flag: "🇦🇿" },
  { code: "BS", name: "Bahamas", flag: "🇧🇸" },
  { code: "BH", name: "Bahrain", flag: "🇧🇭" },
  { code: "BD", name: "Bangladesh", flag: "🇧🇩" },
  { code: "BB", name: "Barbados", flag: "🇧🇧" },
  { code: "BY", name: "Belarus", flag: "🇧🇾" },
  { code: "BE", name: "Belgium", flag: "🇧🇪" },
  { code: "BZ", name: "Belize", flag: "🇧🇿" },
  { code: "BJ", name: "Benin", flag: "🇧🇯" },
  { code: "BT", name: "Bhutan", flag: "🇧🇹" },
  { code: "BO", name: "Bolivia", flag: "🇧🇴" },
  { code: "BA", name: "Bosnia & Herzegovina", flag: "🇧🇦" },
  { code: "BW", name: "Botswana", flag: "🇧🇼" },
  { code: "BR", name: "Brazil", flag: "🇧🇷" },
  { code: "BN", name: "Brunei", flag: "🇧🇳" },
  { code: "BG", name: "Bulgaria", flag: "🇧🇬" },
  { code: "BF", name: "Burkina Faso", flag: "🇧🇫" },
  { code: "BI", name: "Burundi", flag: "🇧🇮" },
  { code: "KH", name: "Cambodia", flag: "🇰🇭" },
  { code: "CM", name: "Cameroon", flag: "🇨🇲" },
  { code: "CA", name: "Canada", flag: "🇨🇦" },
  { code: "CV", name: "Cape Verde", flag: "🇨🇻" },
  { code: "CF", name: "Central African Rep.", flag: "🇨🇫" },
  { code: "TD", name: "Chad", flag: "🇹🇩" },
  { code: "CL", name: "Chile", flag: "🇨🇱" },
  { code: "CN", name: "China", flag: "🇨🇳" },
  { code: "CO", name: "Colombia", flag: "🇨🇴" },
  { code: "KM", name: "Comoros", flag: "🇰🇲" },
  { code: "CG", name: "Congo - Brazzaville", flag: "🇨🇬" },
  { code: "CD", name: "Congo - Kinshasa", flag: "🇨🇩" },
  { code: "CR", name: "Costa Rica", flag: "🇨🇷" },
  { code: "HR", name: "Croatia", flag: "🇭🇷" },
  { code: "CU", name: "Cuba", flag: "🇨🇺" },
  { code: "CY", name: "Cyprus", flag: "🇨🇾" },
  { code: "CZ", name: "Czech Republic", flag: "🇨🇿" },
  { code: "DK", name: "Denmark", flag: "🇩🇰" },
  { code: "DJ", name: "Djibouti", flag: "🇩🇯" },
  { code: "DM", name: "Dominica", flag: "🇩🇲" },
  { code: "DO", name: "Dominican Republic", flag: "🇩🇴" },
  { code: "EC", name: "Ecuador", flag: "🇪🇨" },
  { code: "EG", name: "Egypt", flag: "🇪🇬" },
  { code: "SV", name: "El Salvador", flag: "🇸🇻" },
  { code: "GQ", name: "Equatorial Guinea", flag: "🇬🇶" },
  { code: "ER", name: "Eritrea", flag: "🇪🇷" },
  { code: "EE", name: "Estonia", flag: "🇪🇪" },
  { code: "ET", name: "Ethiopia", flag: "🇪🇹" },
  { code: "FJ", name: "Fiji", flag: "🇫🇯" },
  { code: "FI", name: "Finland", flag: "🇫🇮" },
  { code: "FR", name: "France", flag: "🇫🇷" },
  { code: "GA", name: "Gabon", flag: "🇬🇦" },
  { code: "GM", name: "Gambia", flag: "🇬🇲" },
  { code: "GE", name: "Georgia", flag: "🇬🇪" },
  { code: "DE", name: "Germany", flag: "🇩🇪" },
  { code: "GH", name: "Ghana", flag: "🇬🇭" },
  { code: "GR", name: "Greece", flag: "🇬🇷" },
  { code: "GD", name: "Grenada", flag: "🇬🇩" },
  { code: "GT", name: "Guatemala", flag: "🇬🇹" },
  { code: "GN", name: "Guinea", flag: "🇬🇳" },
  { code: "GW", name: "Guinea-Bissau", flag: "🇬🇼" },
  { code: "GY", name: "Guyana", flag: "🇬🇾" },
  { code: "HT", name: "Haiti", flag: "🇭🇹" },
  { code: "HN", name: "Honduras", flag: "🇭🇳" },
  { code: "HU", name: "Hungary", flag: "🇭🇺" },
  { code: "IS", name: "Iceland", flag: "🇮🇸" },
  { code: "IN", name: "India", flag: "🇮🇳" },
  { code: "ID", name: "Indonesia", flag: "🇮🇩" },
  { code: "IR", name: "Iran", flag: "🇮🇷" },
  { code: "IQ", name: "Iraq", flag: "🇮🇶" },
  { code: "IE", name: "Ireland", flag: "🇮🇪" },
  { code: "IL", name: "Israel", flag: "🇮🇱" },
  { code: "IT", name: "Italy", flag: "🇮🇹" },
  { code: "CI", name: "Ivory Coast", flag: "🇨🇮" },
  { code: "JM", name: "Jamaica", flag: "🇯🇲" },
  { code: "JP", name: "Japan", flag: "🇯🇵" },
  { code: "JO", name: "Jordan", flag: "🇯🇴" },
  { code: "KZ", name: "Kazakhstan", flag: "🇰🇿" },
  { code: "KE", name: "Kenya", flag: "🇰🇪" },
  { code: "KI", name: "Kiribati", flag: "🇰🇮" },
  { code: "KP", name: "North Korea", flag: "🇰🇵" },
  { code: "KR", name: "South Korea", flag: "🇰🇷" },
  { code: "KW", name: "Kuwait", flag: "🇰🇼" },
  { code: "KG", name: "Kyrgyzstan", flag: "🇰🇬" },
  { code: "LA", name: "Laos", flag: "🇱🇦" },
  { code: "LV", name: "Latvia", flag: "🇱🇻" },
  { code: "LB", name: "Lebanon", flag: "🇱🇧" },
  { code: "LS", name: "Lesotho", flag: "🇱🇸" },
  { code: "LR", name: "Liberia", flag: "🇱🇷" },
  { code: "LY", name: "Libya", flag: "🇱🇾" },
  { code: "LI", name: "Liechtenstein", flag: "🇱🇮" },
  { code: "LT", name: "Lithuania", flag: "🇱🇹" },
  { code: "LU", name: "Luxembourg", flag: "🇱🇺" },
  { code: "MK", name: "Macedonia", flag: "🇲🇰" },
  { code: "MG", name: "Madagascar", flag: "🇲🇬" },
  { code: "MW", name: "Malawi", flag: "🇲🇼" },
  { code: "MY", name: "Malaysia", flag: "🇲🇾" },
  { code: "MV", name: "Maldives", flag: "🇲🇻" },
  { code: "ML", name: "Mali", flag: "🇲🇱" },
  { code: "MT", name: "Malta", flag: "🇲🇹" },
  { code: "MH", name: "Marshall Islands", flag: "🇲🇭" },
  { code: "MR", name: "Mauritania", flag: "🇲🇷" },
  { code: "MU", name: "Mauritius", flag: "🇲🇺" },
  { code: "MX", name: "Mexico", flag: "🇲🇽" },
  { code: "FM", name: "Micronesia", flag: "🇫🇲" },
  { code: "MD", name: "Moldova", flag: "🇲🇩" },
  { code: "MC", name: "Monaco", flag: "🇲🇨" },
  { code: "MN", name: "Mongolia", flag: "🇲🇳" },
  { code: "ME", name: "Montenegro", flag: "🇲🇪" },
  { code: "MA", name: "Morocco", flag: "🇲🇦" },
  { code: "MZ", name: "Mozambique", flag: "🇲🇿" },
  { code: "MM", name: "Myanmar", flag: "🇲🇲" },
  { code: "NA", name: "Namibia", flag: "🇳🇦" },
  { code: "NR", name: "Nauru", flag: "🇳🇷" },
  { code: "NP", name: "Nepal", flag: "🇳🇵" },
  { code: "NL", name: "Netherlands", flag: "🇳🇱" },
  { code: "NZ", name: "New Zealand", flag: "🇳🇿" },
  { code: "NI", name: "Nicaragua", flag: "🇳🇮" },
  { code: "NE", name: "Niger", flag: "🇳🇪" },
  { code: "NG", name: "Nigeria", flag: "🇳🇬" },
  { code: "NO", name: "Norway", flag: "🇳🇴" },
  { code: "OM", name: "Oman", flag: "🇴🇲" },
  { code: "PK", name: "Pakistan", flag: "🇵🇰" },
  { code: "PW", name: "Palau", flag: "🇵🇼" },
  { code: "PA", name: "Panama", flag: "🇵🇦" },
  { code: "PG", name: "Papua New Guinea", flag: "🇵🇬" },
  { code: "PY", name: "Paraguay", flag: "🇵🇾" },
  { code: "PE", name: "Peru", flag: "🇵🇪" },
  { code: "PH", name: "Philippines", flag: "🇵🇭" },
  { code: "PL", name: "Poland", flag: "🇵🇱" },
  { code: "PT", name: "Portugal", flag: "🇵🇹" },
  { code: "QA", name: "Qatar", flag: "🇶🇦" },
  { code: "RO", name: "Romania", flag: "🇷🇴" },
  { code: "RU", name: "Russia", flag: "🇷🇺" },
  { code: "RW", name: "Rwanda", flag: "🇷🇼" },
  { code: "KN", name: "St. Kitts & Nevis", flag: "🇰🇳" },
  { code: "LC", name: "St. Lucia", flag: "🇱🇨" },
  { code: "VC", name: "St. Vincent & Grenadines", flag: "🇻🇨" },
  { code: "WS", name: "Samoa", flag: "🇼🇸" },
  { code: "SM", name: "San Marino", flag: "🇸🇲" },
  { code: "ST", name: "Sao Tome & Principe", flag: "🇸🇹" },
  { code: "SA", name: "Saudi Arabia", flag: "🇸🇦" },
  { code: "SN", name: "Senegal", flag: "🇸🇳" },
  { code: "RS", name: "Serbia", flag: "🇷🇸" },
  { code: "SC", name: "Seychelles", flag: "🇸🇨" },
  { code: "SL", name: "Sierra Leone", flag: "🇸🇱" },
  { code: "SG", name: "Singapore", flag: "🇸🇬" },
  { code: "SK", name: "Slovakia", flag: "🇸🇰" },
  { code: "SI", name: "Slovenia", flag: "🇸🇮" },
  { code: "SB", name: "Solomon Islands", flag: "🇸🇧" },
  { code: "SO", name: "Somalia", flag: "🇸🇴" },
  { code: "ZA", name: "South Africa", flag: "🇿🇦" },
  { code: "SS", name: "South Sudan", flag: "🇸🇸" },
  { code: "LK", name: "Sri Lanka", flag: "🇱🇰" },
  { code: "SD", name: "Sudan", flag: "🇸🇩" },
  { code: "SR", name: "Suriname", flag: "🇸🇷" },
  { code: "SZ", name: "Swaziland", flag: "🇸🇿" },
  { code: "SE", name: "Sweden", flag: "🇸🇪" },
  { code: "CH", name: "Switzerland", flag: "🇨🇭" },
  { code: "SY", name: "Syria", flag: "🇸🇾" },
  { code: "TW", name: "Taiwan", flag: "🇹🇼" },
  { code: "TJ", name: "Tajikistan", flag: "🇹🇯" },
  { code: "TZ", name: "Tanzania", flag: "🇹🇿" },
  { code: "TH", name: "Thailand", flag: "🇹🇭" },
  { code: "TL", name: "Timor-Leste", flag: "🇹🇱" },
  { code: "TG", name: "Togo", flag: "🇹🇬" },
  { code: "TO", name: "Tonga", flag: "🇹🇴" },
  { code: "TT", name: "Trinidad & Tobago", flag: "🇹🇹" },
  { code: "TN", name: "Tunisia", flag: "🇹🇳" },
  { code: "TR", name: "Turkey", flag: "🇹🇷" },
  { code: "TM", name: "Turkmenistan", flag: "🇹🇲" },
  { code: "TV", name: "Tuvalu", flag: "🇹🇻" },
  { code: "UG", name: "Uganda", flag: "🇺🇬" },
  { code: "UA", name: "Ukraine", flag: "🇺🇦" },
  { code: "AE", name: "United Arab Emirates", flag: "🇦🇪" },
  { code: "UY", name: "Uruguay", flag: "🇺🇾" },
  { code: "UZ", name: "Uzbekistan", flag: "🇺🇿" },
  { code: "VU", name: "Vanuatu", flag: "🇻🇺" },
  { code: "VA", name: "Vatican City", flag: "🇻🇦" },
  { code: "VE", name: "Venezuela", flag: "🇻🇪" },
  { code: "VN", name: "Vietnam", flag: "🇻🇳" },
  { code: "YE", name: "Yemen", flag: "🇾🇪" },
  { code: "ZM", name: "Zambia", flag: "🇿🇲" },
  { code: "ZW", name: "Zimbabwe", flag: "🇿🇼" },
];

function SearchableCountrySelect({ value, onChange, countries }) {
  const { t } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const wrapperRef = useRef(null);

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredCountries = countries.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase()),
  );

  const selectedCountry = countries.find((c) => c.code === value);

  return (
    <div className="relative" ref={wrapperRef}>
      <div
        className="w-full px-4 py-3 border border-white/[0.08] rounded-2xl bg-white/[0.04] text-white hover:bg-white/[0.06] flex items-center justify-between cursor-pointer focus:outline-none focus:border-[#DC569D]/80 focus:ring-4 focus:ring-[#DC569D]/15 transition-all"
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className="flex items-center gap-2">
          {selectedCountry ? (
            <>
              <span className="text-xl">{selectedCountry.flag}</span>
              <span>{selectedCountry.name}</span>
            </>
          ) : (
            <span className="text-gray-400">Select a country</span>
          )}
        </span>
        <ChevronDown
          size={16}
          className={`text-gray-400 transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </div>

      {isOpen && (
        <div className="absolute z-50 w-full mt-2 bg-[#141416] border border-white/10 rounded-2xl shadow-2xl max-h-60 overflow-hidden flex flex-col">
          <div className="p-2 border-b border-white/[0.06] sticky top-0 bg-[#141416]">
            <div className="relative">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                placeholder={t("chat.search-country") || "Search country..."}
                className="w-full pl-9 pr-3 py-2 bg-white/[0.05] border border-white/[0.08] rounded-xl text-sm text-white focus:outline-none focus:border-[#DC569D]"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                autoFocus
              />
            </div>
          </div>
          <div className="overflow-y-auto flex-1">
            {filteredCountries.map((c) => (
              <div
                key={c.code}
                className={`px-4 py-2 flex items-center gap-3 cursor-pointer hover:bg-white/5 transition-colors ${value === c.code ? "bg-white/10" : ""}`}
                onClick={() => {
                  onChange(c.code);
                  setIsOpen(false);
                  setSearch("");
                }}
              >
                <span className="text-xl">{c.flag}</span>
                <span>{c.name}</span>
                {value === c.code && (
                  <Check size={16} className="ml-auto text-[#DC569D]" />
                )}
              </div>
            ))}
            {filteredCountries.length === 0 && (
              <div className="p-4 text-center text-gray-500 text-sm">
                No countries found
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// PayPal configuration
let paypalEnvironment = import.meta.env.VITE_PAYPAL_ENVIRONMENT;
let paypalClientId =
  paypalEnvironment === "sandbox"
    ? import.meta.env.VITE_PAYPAL_CLIENT_ID_TEST
    : import.meta.env.VITE_PAYPAL_CLIENT_ID;

// Card input component with Stripe Elements
function CardInput({ onPaymentProcess, isProcessing, totalAmount }) {
  const stripe = useStripe();
  const elements = useElements();
  const { t } = useI18n();
  const [cardNumberComplete, setCardNumberComplete] = useState(false);
  const [cardExpiryComplete, setCardExpiryComplete] = useState(false);
  const [cardCvcComplete, setCardCvcComplete] = useState(false);
  const [cardErrors, setCardErrors] = useState({});

  const handleCardNumberChange = (event) => {
    setCardNumberComplete(event.complete);
    setCardErrors((prev) => ({
      ...prev,
      cardNumber: event.error?.message || null,
    }));
  };

  const handleCardExpiryChange = (event) => {
    setCardExpiryComplete(event.complete);
    setCardErrors((prev) => ({
      ...prev,
      cardExpiry: event.error?.message || null,
    }));
  };

  const handleCardCvcChange = (event) => {
    setCardCvcComplete(event.complete);
    setCardErrors((prev) => ({
      ...prev,
      cardCvc: event.error?.message || null,
    }));
  };

  const allFieldsComplete =
    cardNumberComplete && cardExpiryComplete && cardCvcComplete;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!stripe || !elements || !allFieldsComplete) return;
    await onPaymentProcess(stripe, elements);
  };

  const elementStyle = {
    style: {
      base: {
        fontSize: "16px",
        color: "#ffffff",
        "::placeholder": {
          color: "#9ca3af",
        },
      },
      invalid: {
        color: "#ef4444",
      },
    },
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <label className="block text-white text-sm font-medium">
          {t("chat.tokens.card-number")}
        </label>
        <div className="px-4 py-3.5 border border-white/[0.08] rounded-2xl bg-white/[0.04]">
          <CardNumberElement
            onChange={handleCardNumberChange}
            options={elementStyle}
          />
        </div>
        {cardErrors.cardNumber && (
          <div className="text-red-400 text-sm">{cardErrors.cardNumber}</div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="block text-white text-sm font-medium">MM/YY</label>
          <div className="px-4 py-3.5 border border-white/[0.08] rounded-2xl bg-white/[0.04]">
            <CardExpiryElement
              onChange={handleCardExpiryChange}
              options={elementStyle}
            />
          </div>
          {cardErrors.cardExpiry && (
            <div className="text-red-400 text-sm">{cardErrors.cardExpiry}</div>
          )}
        </div>

        <div className="space-y-2">
          <label className="block text-white text-sm font-medium">CVC</label>
          <div className="px-4 py-3.5 border border-white/[0.08] rounded-2xl bg-white/[0.04]">
            <CardCvcElement
              onChange={handleCardCvcChange}
              options={elementStyle}
            />
          </div>
          {cardErrors.cardCvc && (
            <div className="text-red-400 text-sm">{cardErrors.cardCvc}</div>
          )}
        </div>
      </div>

      <button
        type="submit"
        disabled={!stripe || isProcessing || !allFieldsComplete}
        className={`${BTN_GLOW} w-full flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed`}
      >
        {isProcessing && (
          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
        )}
        {isProcessing
          ? t("chat.tokens.processing")
          : !allFieldsComplete
            ? t("chat.tokens.enter-card")
            : `${t("chat.tokens.pay")} $${Number(totalAmount).toFixed(2)}`}
      </button>
    </form>
  );
}

// Shown while the assistant is responding. For a generation turn we know is
// coming (the bot just quoted a cost), swap the typing dots for the
/** Modal de compra de tokens (tarjeta, PayPal, cripto vía Odeleite). Montarlo solo cuando está abierto. */
export default function BuyTokensModal({ tokens, onClose, onPurchased }) {
  const { t } = useI18n();
  const fetchUserTokens = onPurchased;
  const handleCloseTokenModal = onClose;
  const [tokenPurchaseStep, setTokenPurchaseStep] = useState("select-amount");
  const [purchaseAmount, setPurchaseAmount] = useState(6);
  const [selectedGateway, setSelectedGateway] = useState("card");
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [paymentMessage, setPaymentMessage] = useState("");
  const [paymentMessageType, setPaymentMessageType] = useState("");
  const [paymentDetails, setPaymentDetails] = useState(null);
  const [paypalLoaded, setPaypalLoaded] = useState(false);
  const [paypalContainerReady, setPaypalContainerReady] = useState(false);
  const [paypalInstance, setPaypalInstance] = useState(null);

  // Billing Details State
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [address, setAddress] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [country, setCountry] = useState("US");

  useEffect(() => {
    getBillingInfo()
      .then((response) => {
        const data = response?.billing_info;
        if (data) {
          if (data.first_name) setFirstName(data.first_name);
          if (data.last_name) setLastName(data.last_name);
          if (data.address) setAddress(data.address);
          if (data.postal_code) setPostalCode(data.postal_code);
          if (data.country_code) setCountry(data.country_code);
        }
      })
      .catch(() => {
        // Silent fail
      });
  }, []);

  const calculateTokens = (dollars) => dollars * 100;

  const calculateVAT = (amount) => {
    if (country === "GB") {
      const vatRate = 0.2;
      return Number((amount * vatRate).toFixed(2));
    }
    const taxRate = 0.15;
    return Number((amount * taxRate).toFixed(2));
  };

  const getTaxLabel = () => {
    return country === "GB" ? "VAT (20%)" : "Tax (15%)";
  };

  const calculateTotalWithVAT = (baseAmount) => {
    const vat = calculateVAT(baseAmount);
    return Number((baseAmount + vat).toFixed(2));
  };

  const getPaymentBreakdown = (baseAmount) => {
    const subtotal = Number(baseAmount) || 0;
    const vat = calculateVAT(subtotal);
    const total = calculateTotalWithVAT(subtotal);
    const tokens = calculateTokens(subtotal);
    const isUK = country === "GB";

    return {
      subtotal,
      vat,
      total,
      tokens,
      taxLabel: getTaxLabel(),
      taxRate: isUK ? 0.2 : 0.15,
      taxType: isUK ? "vat" : "tax",
      vatAmount: isUK ? vat : 0,
      taxAmount: !isUK ? vat : 0,
    };
  };

  const handleAmountChange = (e) => {
    const value = e.target.value;
    if (value === "" || (!isNaN(value) && Number(value) >= 0)) {
      setPurchaseAmount(value);
    }
  };

  const handleAmountBlur = () => {
    if (purchaseAmount === "" || Number(purchaseAmount) < 6) {
      setPurchaseAmount(6);
    }
  };

  const handleContinueToPayment = () => {
    const amount = Number(purchaseAmount);
    if (amount >= 6) {
      setTokenPurchaseStep("select-gateway");
    }
  };

  const handlePaypalPayment = async (order) => {
    setPaymentMessage("");
    setPaymentMessageType("");
    setPaymentDetails(null);

    try {
      const breakdown = getPaymentBreakdown(Number(purchaseAmount) || 0);

      if (order.status !== "COMPLETED") {
        setTokenPurchaseStep("error");
        setPaymentMessage(`Payment not completed. Status: ${order.status}`);
        setPaymentMessageType("error");
        return;
      }

      const purchaseUnits = order.purchase_units;
      if (!purchaseUnits || purchaseUnits.length === 0) {
        setTokenPurchaseStep("error");
        setPaymentMessage("Invalid payment structure - no purchase units");
        setPaymentMessageType("error");
        return;
      }

      const captures = purchaseUnits[0]?.payments?.captures;
      if (!captures || captures.length === 0) {
        setTokenPurchaseStep("error");
        setPaymentMessage("Payment was not captured successfully");
        setPaymentMessageType("error");
        return;
      }

      const captureStatus = captures[0]?.status;
      const captureAmount = captures[0]?.amount?.value;
      const captureCurrency = captures[0]?.amount?.currency_code;
      const captureId = captures[0]?.id;

      if (captureStatus !== "COMPLETED") {
        setTokenPurchaseStep("error");
        setPaymentMessage(`Payment capture failed. Status: ${captureStatus}`);
        setPaymentMessageType("error");
        return;
      }

      if (parseFloat(captureAmount) !== parseFloat(breakdown.total)) {
        setTokenPurchaseStep("error");
        setPaymentMessage(
          `Amount mismatch: Expected $${breakdown.total}, captured $${captureAmount}`,
        );
        setPaymentMessageType("error");
        return;
      }

      if (captureCurrency !== "USD") {
        setTokenPurchaseStep("error");
        setPaymentMessage(
          `Invalid currency: ${captureCurrency}. Only USD is accepted.`,
        );
        setPaymentMessageType("error");
        return;
      }

      const payer = order.payer;
      const paypalBreakdown = captures[0]?.seller_receivable_breakdown;

      const response = await fetch(
        `${import.meta.env.VITE_APP_BACKEND_URL}payments/process-paypal`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + Cookies.get("token"),
          },
          body: JSON.stringify({
            amount: breakdown.subtotal,
            currency: "USD",
            gateway: "paypal",
            order_id: order.id,
            payment_details: order,
            tokens_to_add: breakdown.tokens,
            payment_breakdown: {
              subtotal: breakdown.subtotal,
              vat_rate: breakdown.taxRate,
              vat_amount: breakdown.vatAmount,
              tax_amount: breakdown.taxAmount,
              tax_rate: breakdown.taxRate * 100,
              tax_type: breakdown.taxType,
              total_amount: breakdown.total,
              tokens_to_add: breakdown.tokens,
            },
            billing_details: {
              first_name: firstName,
              last_name: lastName,
              address: address,
              postal_code: postalCode,
              country: country,
            },
            capture_details: {
              capture_id: captureId,
              capture_status: captureStatus,
              capture_amount: captureAmount,
              capture_currency: captureCurrency,
              paypal_fee: paypalBreakdown?.paypal_fee,
              net_amount: paypalBreakdown?.net_amount,
            },
            environment: paypalEnvironment,
            payer_details: payer
              ? {
                  payer_id: payer.payer_id,
                  email: payer.email_address,
                  country: payer.address?.country_code,
                }
              : null,
          }),
        },
      );
      const result = await response.json();

      if (result.success) {
        setTokenPurchaseStep("success");
        setPaymentMessage(result.message || "Payment successful");
        setPaymentMessageType("success");
        setPaymentDetails({
          tokens_added: result.data?.tokens_added ?? breakdown.tokens,
          total_paid: result.data?.amount_paid ?? breakdown.total,
          currency: result.data?.currency ?? "USD",
          payment_id: result.data?.transaction_id ?? order.id,
          new_token_balance: result.data?.new_token_balance,
        });
        await fetchUserTokens();
      } else {
        setTokenPurchaseStep("error");
        setPaymentMessage(result.message || "Payment failed");
        setPaymentMessageType("error");
      }
    } catch (error) {
      console.error("Error processing PayPal payment:", error);
      setTokenPurchaseStep("error");
      setPaymentMessage(`Payment failed: ${error.message}`);
      setPaymentMessageType("error");
    }
  };

  const loadPaypalPaymentForm = async () => {
    try {
      if (!paypalClientId) {
        setPaymentMessage(
          "PayPal is currently unavailable. Please choose another payment method.",
        );
        setPaymentMessageType("error");
        setTokenPurchaseStep("select-gateway");
        return;
      }

      if (!window.paypal) {
        const script = document.createElement("script");
        script.src = `https://www.paypal.com/sdk/js?client-id=${paypalClientId}&currency=USD&intent=capture&components=buttons`;
        script.async = true;
        document.head.appendChild(script);

        await new Promise((resolve, reject) => {
          script.onload = resolve;
          script.onerror = reject;
        });
      }

      setPaypalLoaded(true);
      setPaypalContainerReady(true);

      const container = document.querySelector(
        "#paypal-button-container-chat",
      );
      if (!container) {
        throw new Error("PayPal container not found");
      }
      container.innerHTML = "";

      const buttons = window.paypal.Buttons({
        style: {
          layout: "vertical",
          color: "blue",
          shape: "rect",
          label: "paypal",
        },
        fundingSource: window.paypal.FUNDING.PAYPAL,
        createOrder: (data, actions) => {
          const breakdown = getPaymentBreakdown(Number(purchaseAmount) || 0);
          const itemTotal = Number(breakdown.subtotal.toFixed(2));
          const taxTotal = Number(breakdown.vat.toFixed(2));
          const total = Number(breakdown.total.toFixed(2));

          return actions.order.create({
            purchase_units: [
              {
                amount: {
                  value: total.toString(),
                  currency_code: "USD",
                  breakdown: {
                    item_total: {
                      currency_code: "USD",
                      value: itemTotal.toString(),
                    },
                    tax_total: {
                      currency_code: "USD",
                      value: taxTotal.toString(),
                    },
                  },
                },
                description: `${breakdown.tokens} Reelmotion Tokens (Subtotal: $${itemTotal} + Tax: $${taxTotal})`,
                custom_id: `tokens-${breakdown.tokens}-total-${total}`,
              },
            ],
            application_context: {
              shipping_preference: "NO_SHIPPING",
              user_action: "PAY_NOW",
              brand_name: "Reelmotion AI",
              landing_page: "BILLING",
              payment_method: {
                payee_preferred: "IMMEDIATE_PAYMENT_REQUIRED",
                payer_selected: "PAYPAL",
              },
            },
          });
        },
        onApprove: async (data, actions) => {
          setIsProcessingPayment(true);
          try {
            const order = await actions.order.capture();
            await handlePaypalPayment(order);
          } catch (error) {
            console.error("Error capturing PayPal order:", error);
            setTokenPurchaseStep("error");
            setPaymentMessage("Payment capture failed. Please try again.");
            setPaymentMessageType("error");
          } finally {
            setIsProcessingPayment(false);
          }
        },
        onError: (err) => {
          console.error("PayPal error:", err);
          setTokenPurchaseStep("error");
          setPaymentMessage("PayPal payment failed. Please try again.");
          setPaymentMessageType("error");
        },
      });

      await buttons.render("#paypal-button-container-chat");
      setPaypalInstance(buttons);
    } catch (error) {
      console.error("Error loading PayPal Payment Form:", error);
      setPaypalLoaded(false);
      setPaypalContainerReady(false);
    }
  };

  useEffect(() => {
    if (
      selectedGateway === "paypal" &&
      tokenPurchaseStep === "payment-method" &&
      !paypalLoaded
    ) {
      const timer = setTimeout(() => {
        loadPaypalPaymentForm();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [selectedGateway, tokenPurchaseStep, paypalLoaded]);

  useEffect(() => {
    if (tokenPurchaseStep === "select-gateway") {
      setPaypalLoaded(false);
      setPaypalContainerReady(false);
      if (paypalInstance) {
        setPaypalInstance(null);
      }
    }
  }, [selectedGateway, tokenPurchaseStep]);

  const handleStripePayment = async (stripe, elements) => {
    setIsProcessingPayment(true);
    setPaymentMessage("");

    try {
      const breakdown = getPaymentBreakdown(Number(purchaseAmount) || 0);

      const { error, paymentMethod } = await stripe.createPaymentMethod({
        type: "card",
        card: elements.getElement(CardNumberElement),
        billing_details: {
          name: `${firstName} ${lastName}`,
          address: {
            line1: address,
            postal_code: postalCode,
            country: country,
          },
        },
      });

      if (error) {
        setPaymentMessage(error.message);
        setTokenPurchaseStep("error");
        return;
      }

      const response = await fetch(
        `${import.meta.env.VITE_APP_BACKEND_URL}payments/create-payment-intent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + Cookies.get("token"),
          },
          body: JSON.stringify({
            payment_method_id: paymentMethod.id,
            amount: breakdown.total,
            tokens: breakdown.tokens,
            vat_amount: breakdown.vatAmount,
            tax_amount: breakdown.taxAmount,
            tax_rate: breakdown.taxRate * 100,
            tax_type: breakdown.taxType,
            billing_details: {
              first_name: firstName,
              last_name: lastName,
              address: address,
              postal_code: postalCode,
              country: country,
            },
          }),
        },
      );

      const result = await response.json();
      console.log("Backend response:", result);

      if (result.success) {
        // Payment successful - backend already processed everything
        setPaymentDetails(result.data);
        await fetchUserTokens();
        setTokenPurchaseStep("success");
      } else if (
        result.requires_action &&
        result.payment_intent_client_secret
      ) {
        // Payment requires 3D Secure authentication
        console.log("3D Secure required, confirming card payment...");
        const { error: confirmError, paymentIntent } =
          await stripe.confirmCardPayment(result.payment_intent_client_secret);

        if (confirmError) {
          throw new Error(
            confirmError.message || "3D Secure authentication failed.",
          );
        }

        if (paymentIntent && paymentIntent.status === "succeeded") {
          // 3DS completed - confirm with backend
          console.log("3DS succeeded, confirming payment with backend...");
          const confirmResponse = await fetch(
            `${import.meta.env.VITE_APP_BACKEND_URL}payments/confirm-payment`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: "Bearer " + Cookies.get("token"),
              },
              body: JSON.stringify({
                payment_intent_id: paymentIntent.id,
              }),
            },
          );

          const confirmResult = await confirmResponse.json();
          console.log("Confirm payment response:", confirmResult);

          if (!confirmResponse.ok || !confirmResult.success) {
            throw new Error(
              confirmResult.message ||
                "Failed to confirm payment after 3D Secure.",
            );
          }

          // Payment confirmed successfully after 3DS
          setPaymentDetails({
            payment_intent_id: paymentIntent.id,
            total_paid: confirmResult.total_paid || breakdown.total,
            tokens_added: confirmResult.tokens_added || breakdown.tokens,
          });
          await fetchUserTokens();
          setTokenPurchaseStep("success");
        } else {
          throw new Error("Payment was not completed. Please try again.");
        }
      } else {
        throw new Error(result.message || "Payment failed");
      }
    } catch (error) {
      console.error("Error processing Stripe payment:", error);
      setPaymentMessage(error.message || "An error occurred during payment");
      setTokenPurchaseStep("error");
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const handleOdeleitePaid = useCallback(async () => {
    await fetchUserTokens();
    setTokenPurchaseStep("success");
  }, [fetchUserTokens]);

  const handleOdeleiteFailed = useCallback((message) => {
    setPaymentMessage(message);
    setTokenPurchaseStep("error");
  }, []);

  const cryptoAllowed =
    getPaymentBreakdown(Number(purchaseAmount) || 0).total <= ODELEITE_MAX_USD;

  // Portal: el sidebar usa backdrop-blur, que atrapa a los hijos `fixed` dentro de él.
  return createPortal(
    <Elements stripe={stripePromise}>
      <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xl overflow-hidden">
        <div aria-hidden className="ui-float pointer-events-none absolute top-1/4 left-1/3 w-[420px] h-[420px] rounded-full bg-[#DC569D]/15 blur-[120px]" />
        <div role="dialog" aria-modal="true" className={`${CARD_GLASS} ${tokenPurchaseStep === "payment-method" && selectedGateway === "crypto" ? "max-w-[680px]" : "max-w-[440px]"} max-h-[94vh] transition-[max-width] duration-300 overflow-y-auto custom-scrollbar`}>
          {/* Modal Header */}
          <div className="flex items-center justify-between px-7 pt-7 pb-2">
            <h2 className="text-[22px] font-semibold tracking-tight text-white">
              {tokenPurchaseStep === "select-amount" && t("chat.tokens.title")}
              {tokenPurchaseStep === "select-gateway" && t("chat.tokens.gateway")}
              {tokenPurchaseStep === "payment-method" && t("chat.tokens.method")}
              {tokenPurchaseStep === "success" && t("chat.tokens.success")}
              {tokenPurchaseStep === "error" && t("chat.tokens.error")}
            </h2>
            <button
              onClick={handleCloseTokenModal}
              aria-label="Close"
              className="w-8 h-8 rounded-full flex items-center justify-center bg-white/[0.06] text-gray-400 hover:bg-white/[0.12] hover:text-white hover:rotate-90 transition-all duration-300"
            >
              <X size={16} />
            </button>
          </div>

          {/* Modal Content */}
          <div className="px-7 pb-7 pt-3">
            {/* Step 1: Select Amount */}
            {tokenPurchaseStep === "select-amount" && (
              <div className="space-y-6">
                <p className="text-gray-400 text-[14px] leading-relaxed -mt-1">
                  {t("chat.tokens.description")}
                </p>

                {(() => {
                  const breakdown = getPaymentBreakdown(Number(purchaseAmount) || 0);
                  return (
                    <>
                      {/* Lo que recibes, grande */}
                      <div className="relative overflow-hidden rounded-3xl border border-[#DC569D]/25 bg-gradient-to-br from-[#DC569D]/15 via-[#DC569D]/[0.04] to-transparent px-5 py-6 text-center">
                        <div aria-hidden className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 w-56 h-32 rounded-full bg-[#DC569D]/25 blur-3xl" />
                        <div className="relative text-[12px] uppercase tracking-[0.14em] text-[#f0a6cb]/80 font-medium">
                          {t("chat.tokens.receive").replace(/:$/, "")}
                        </div>
                        <div className="relative mt-1 flex items-baseline justify-center gap-2">
                          <span className="text-[44px] leading-none font-semibold tracking-tight text-white tabular-nums">
                            {breakdown.tokens.toLocaleString()}
                          </span>
                          <span className="text-[15px] text-gray-400">tokens</span>
                        </div>
                      </div>

                      {/* Monto */}
                      <div className="space-y-3">
                        <label htmlFor="token-amount" className="block text-[13px] font-medium text-gray-400">
                          {t("chat.tokens.amount")}
                        </label>
                        <div className="relative">
                          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[20px] font-medium text-gray-500">$</span>
                          <input
                            id="token-amount"
                            type="number"
                            inputMode="numeric"
                            min="6"
                            step="1"
                            value={purchaseAmount}
                            onChange={handleAmountChange}
                            onBlur={handleAmountBlur}
                            className={`${fieldClass(false, "pl-9 pr-4 py-3.5")} text-[20px] font-semibold tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`}
                            placeholder="6"
                          />
                        </div>
                        <div className="grid grid-cols-4 gap-2">
                          {AMOUNT_PRESETS.map((v) => (
                            <button
                              key={v}
                              type="button"
                              onClick={() => setPurchaseAmount(v)}
                              className={`h-10 rounded-xl text-[14px] font-medium transition-all active:scale-95 ${
                                Number(purchaseAmount) === v
                                  ? "bg-[#DC569D]/15 text-white ring-1 ring-[#DC569D]/60"
                                  : "bg-white/[0.04] text-gray-300 ring-1 ring-white/[0.08] hover:bg-white/[0.08] hover:text-white"
                              }`}
                            >
                              ${v}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Desglose */}
                      <div className="rounded-2xl bg-white/[0.03] border border-white/[0.06] px-4 py-3 space-y-1.5 text-[14px]">
                        <div className="flex justify-between">
                          <span className="text-gray-500">{t("chat.tokens.subtotal").replace(/:$/, "")}</span>
                          <span className="text-gray-300 tabular-nums">${breakdown.subtotal.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">{breakdown.taxLabel}</span>
                          <span className="text-gray-300 tabular-nums">${breakdown.vat.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between items-baseline pt-2 mt-1 border-t border-white/[0.06]">
                          <span className="text-white font-medium">{t("chat.tokens.total").replace(/:$/, "")}</span>
                          <span className="text-white font-semibold text-[18px] tabular-nums">${breakdown.total.toFixed(2)}</span>
                        </div>
                      </div>
                    </>
                  );
                })()}

                <button
                  onClick={handleContinueToPayment}
                  disabled={!purchaseAmount || Number(purchaseAmount) < 6}
                  className={`${BTN_GLOW} w-full disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  {t("chat.tokens.continue")}
                </button>
              </div>
            )}

            {/* Step 2: Select Gateway */}
            {tokenPurchaseStep === "select-gateway" && (
              <div className="space-y-6">
                <div className="bg-white/[0.03] border border-white/[0.06] p-4 rounded-2xl">
                  {(() => {
                    const breakdown = getPaymentBreakdown(
                      Number(purchaseAmount) || 0,
                    );
                    return (
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-gray-400">{t("chat.tokens.total-label")}</span>
                          <span className="text-[#DC569D] font-bold">
                            ${breakdown.total.toFixed(2)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">{t("chat.tokens.tokens-label")}</span>
                          <span className="text-white">
                            {breakdown.tokens} tokens
                          </span>
                        </div>
                      </div>
                    );
                  })()}
                </div>

                <div className="space-y-3">
                  <h3 className="text-white font-medium">
                    {t("chat.tokens.choose-method")}
                  </h3>

                  <div
                    onClick={() => setSelectedGateway("card")}
                    className={`cursor-pointer p-4 rounded-2xl border transition-all ${
                      selectedGateway === "card"
                        ? "border-[#DC569D]/70 bg-[#DC569D]/10"
                        : "border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.06] hover:border-white/[0.14]"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-white/[0.06] text-emerald-400 rounded-xl flex items-center justify-center">
                        <CreditCard className="h-5 w-5 text-emerald-400" />
                      </div>
                      <div>
                        <div className="text-white font-medium">
                          {t("chat.tokens.card")}
                        </div>
                        <div className="text-gray-400 text-sm">
                          {t("chat.tokens.card-desc")}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* PayPal Account Option */}
                  <div
                    onClick={() => {
                      if (!paypalClientId) {
                        console.warn(
                          "PayPal disabled: VITE_PAYPAL_CLIENT_ID is not set.",
                        );
                        return;
                      }
                      setSelectedGateway("paypal");
                    }}
                    className={`p-4 rounded-2xl border transition-all ${
                      !paypalClientId
                        ? "cursor-not-allowed opacity-50 border-white/[0.06]"
                        : selectedGateway === "paypal"
                          ? "cursor-pointer border-[#DC569D]/70 bg-[#DC569D]/10"
                          : "cursor-pointer border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.06] hover:border-white/[0.14]"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-white/[0.06] rounded-xl flex items-center justify-center">
                        <svg
                          className="w-5 h-5 text-sky-400"
                          fill="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path d="M7.076 21.337H2.47a.641.641 0 0 1-.633-.74L4.944.901C5.026.382 5.474 0 5.998 0h7.46c2.57 0 4.578.543 5.69 1.81 1.01 1.15 1.304 2.42 1.012 4.287-.023.143-.047.288-.077.437-.983 4.814-4.622 6.969-8.956 6.969H8.563c-.34 0-.62.24-.669.566l-.284 1.793-.13.919c-.028.213-.174.339-.386.339z" />
                        </svg>
                      </div>
                      <div>
                        <div className="text-white font-medium">
                          PayPal Account
                        </div>
                        <div className="text-gray-400 text-sm">
                          {paypalClientId
                            ? "Login to your PayPal account or create one"
                            : "PayPal is not configured (contact support)"}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div
                    onClick={() => cryptoAllowed && setSelectedGateway("crypto")}
                    aria-disabled={!cryptoAllowed}
                    className={`p-4 rounded-2xl border transition-all ${
                      !cryptoAllowed
                        ? "border-white/[0.06] opacity-50 cursor-not-allowed"
                        : selectedGateway === "crypto"
                          ? "cursor-pointer border-[#DC569D]/70 bg-[#DC569D]/10"
                          : "cursor-pointer border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.06] hover:border-white/[0.14]"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-white/[0.06] rounded-xl flex items-center justify-center">
                        <Wallet className="h-5 w-5 text-violet-400" />
                      </div>
                      <div>
                        <div className="text-white font-medium">
                          {t("chat.tokens.crypto")}
                        </div>
                        <div className="text-gray-400 text-sm">
                          {cryptoAllowed
                            ? t("chat.tokens.crypto-desc")
                            : t("chat.tokens.odeleite-max")}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => setTokenPurchaseStep("select-amount")}
                    className="flex-1 h-[52px] px-4 rounded-2xl bg-white/[0.06] text-gray-200 hover:bg-white/[0.1] hover:text-white active:scale-[0.98] transition-all"
                  >
                    {t("chat.tokens.back")}
                  </button>
                  <button
                    onClick={() => setTokenPurchaseStep("payment-method")}
                    className={`${BTN_GLOW} flex-1`}
                  >
                    {t("chat.tokens.continue-btn")}
                  </button>
                </div>
              </div>
            )}

            {/* Step 3: Payment Method */}
            {tokenPurchaseStep === "payment-method" && (
              <div className="space-y-6">
                {selectedGateway === "card" && (
                  <div className="space-y-4">
                    <h3 className="text-white font-medium">
                      {t("chat.tokens.card-payment")}
                    </h3>

                    {/* Billing Info */}
                    <div className="space-y-4 pt-2 pb-6 border-b border-white/[0.06]">
                      <h3 className="text-lg font-semibold text-white">
                        {t("chat.tokens.billing")}
                      </h3>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="block text-gray-400 text-[13px] font-medium">
                            {t("chat.tokens.first-name")}
                          </label>
                          <input
                            type="text"
                            required
                            value={firstName}
                            onChange={(e) => setFirstName(e.target.value)}
                            className="w-full px-4 py-3 border border-white/[0.08] rounded-2xl bg-white/[0.04] text-white hover:bg-white/[0.06] focus:outline-none focus:border-[#DC569D]/80 focus:ring-4 focus:ring-[#DC569D]/15 transition-all"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="block text-gray-400 text-[13px] font-medium">
                            {t("chat.tokens.last-name")}
                          </label>
                          <input
                            type="text"
                            required
                            value={lastName}
                            onChange={(e) => setLastName(e.target.value)}
                            className="w-full px-4 py-3 border border-white/[0.08] rounded-2xl bg-white/[0.04] text-white hover:bg-white/[0.06] focus:outline-none focus:border-[#DC569D]/80 focus:ring-4 focus:ring-[#DC569D]/15 transition-all"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="block text-gray-400 text-[13px] font-medium">
                          {t("chat.tokens.address")}
                        </label>
                        <input
                          type="text"
                          required
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          className="w-full px-4 py-3 border border-white/[0.08] rounded-2xl bg-white/[0.04] text-white hover:bg-white/[0.06] focus:outline-none focus:border-[#DC569D]/80 focus:ring-4 focus:ring-[#DC569D]/15 transition-all"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="block text-gray-400 text-[13px] font-medium">
                            {t("chat.tokens.country")}
                          </label>
                          <div className="relative">
                            <SearchableCountrySelect
                              value={country}
                              onChange={setCountry}
                              countries={COUNTRIES}
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <label className="block text-gray-400 text-[13px] font-medium">
                            {t("chat.tokens.postal")}
                          </label>
                          <input
                            type="text"
                            required
                            value={postalCode}
                            onChange={(e) => setPostalCode(e.target.value)}
                            className="w-full px-4 py-3 border border-white/[0.08] rounded-2xl bg-white/[0.04] text-white hover:bg-white/[0.06] focus:outline-none focus:border-[#DC569D]/80 focus:ring-4 focus:ring-[#DC569D]/15 transition-all"
                          />
                        </div>
                      </div>
                    </div>

                    <CardInput
                      onPaymentProcess={handleStripePayment}
                      isProcessing={isProcessingPayment}
                      totalAmount={
                        getPaymentBreakdown(Number(purchaseAmount) || 0)
                          .total
                      }
                    />

                    <div className="bg-white/[0.03] border border-white/[0.06] p-4 rounded-2xl mt-4">
                      {(() => {
                        const breakdown = getPaymentBreakdown(
                          Number(purchaseAmount) || 0,
                        );
                        return (
                          <>
                            <div className="flex justify-between items-center">
                              <span className="text-gray-400">
                                {t("chat.tokens.subtotal")}
                              </span>
                              <span className="text-white font-medium">
                                ${breakdown.subtotal.toFixed(2)}
                              </span>
                            </div>
                            <div className="flex justify-between items-center mt-1">
                              <span className="text-gray-400">
                                {breakdown.taxLabel}:
                              </span>
                              <span className="text-white font-medium">
                                ${breakdown.vat.toFixed(2)}
                              </span>
                            </div>
                            <div className="border-t border-white/[0.06] mt-2 pt-2">
                              <div className="flex justify-between items-center">
                                <span className="text-white font-semibold">
                                  {t("chat.tokens.total")}
                                </span>
                                <span className="text-[#DC569D] font-bold text-lg">
                                  ${breakdown.total.toFixed(2)}
                                </span>
                              </div>
                            </div>
                          </>
                        );
                      })()}
                    </div>

                    <button
                      onClick={() => setTokenPurchaseStep("select-gateway")}
                      disabled={isProcessingPayment}
                      className="w-full h-[52px] px-4 rounded-2xl bg-white/[0.06] text-gray-200 hover:bg-white/[0.1] hover:text-white active:scale-[0.98] transition-all disabled:opacity-50 mt-4"
                    >
                      {t("chat.quick.back")}
                    </button>
                  </div>
                )}

                {selectedGateway === "paypal" && (
                  <div className="space-y-4">
                    <h3 className="text-white font-medium">
                      PayPal Account Payment
                    </h3>

                    {/* Billing Info */}
                    <div className="space-y-4 pt-2 pb-6 border-b border-white/[0.06]">
                      <h3 className="text-lg font-semibold text-white">
                        {t("chat.tokens.billing")}
                      </h3>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="block text-gray-400 text-[13px] font-medium">
                            {t("chat.tokens.first-name")}
                          </label>
                          <input
                            type="text"
                            required
                            value={firstName}
                            onChange={(e) => setFirstName(e.target.value)}
                            className="w-full px-4 py-3 border border-white/[0.08] rounded-2xl bg-white/[0.04] text-white hover:bg-white/[0.06] focus:outline-none focus:border-[#DC569D]/80 focus:ring-4 focus:ring-[#DC569D]/15 transition-all"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="block text-gray-400 text-[13px] font-medium">
                            {t("chat.tokens.last-name")}
                          </label>
                          <input
                            type="text"
                            required
                            value={lastName}
                            onChange={(e) => setLastName(e.target.value)}
                            className="w-full px-4 py-3 border border-white/[0.08] rounded-2xl bg-white/[0.04] text-white hover:bg-white/[0.06] focus:outline-none focus:border-[#DC569D]/80 focus:ring-4 focus:ring-[#DC569D]/15 transition-all"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="block text-gray-400 text-[13px] font-medium">
                          {t("chat.tokens.address")}
                        </label>
                        <input
                          type="text"
                          required
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          className="w-full px-4 py-3 border border-white/[0.08] rounded-2xl bg-white/[0.04] text-white hover:bg-white/[0.06] focus:outline-none focus:border-[#DC569D]/80 focus:ring-4 focus:ring-[#DC569D]/15 transition-all"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="block text-gray-400 text-[13px] font-medium">
                            {t("chat.tokens.country")}
                          </label>
                          <div className="relative">
                            <SearchableCountrySelect
                              value={country}
                              onChange={setCountry}
                              countries={COUNTRIES}
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <label className="block text-gray-400 text-[13px] font-medium">
                            {t("chat.tokens.postal")}
                          </label>
                          <input
                            type="text"
                            required
                            value={postalCode}
                            onChange={(e) => setPostalCode(e.target.value)}
                            className="w-full px-4 py-3 border border-white/[0.08] rounded-2xl bg-white/[0.04] text-white hover:bg-white/[0.06] focus:outline-none focus:border-[#DC569D]/80 focus:ring-4 focus:ring-[#DC569D]/15 transition-all"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="bg-white/[0.03] border border-white/[0.06] p-4 rounded-2xl border border-blue-500/30">
                      <h4 className="text-white font-medium mb-3 flex items-center gap-2">
                        <svg
                          className="w-5 h-5 text-blue-500"
                          fill="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path d="M7.076 21.337H2.47a.641.641 0 0 1-.633-.74L4.944.901C5.026.382 5.474 0 5.998 0h7.46c2.57 0 4.578.543 5.69 1.81 1.01 1.15 1.304 2.42 1.012 4.287-.023.143-.047.288-.077.437-.983 4.814-4.622 6.969-8.956 6.969H8.563c-.34 0-.62.24-.669.566l-.284 1.793-.13.919c-.028.213-.174.339-.386.339z" />
                        </svg>
                        Login to PayPal Account
                      </h4>

                      {!paypalContainerReady && (
                        <div className="text-center py-4 mb-4">
                          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#DC569D] mx-auto mb-2"></div>
                          <p className="text-gray-400 text-sm">
                            Loading PayPal payment options...
                          </p>
                        </div>
                      )}

                      <div
                        id="paypal-button-container-chat"
                        className={
                          !paypalContainerReady
                            ? "opacity-50 pointer-events-none"
                            : ""
                        }
                        style={{ minHeight: "50px" }}
                      ></div>

                      <div className="mt-3 text-center">
                        <p className="text-gray-400 text-xs">
                          Login to your existing PayPal account or create a
                          new one
                        </p>
                      </div>
                    </div>

                    <div className="bg-white/[0.03] border border-white/[0.06] p-4 rounded-2xl mt-4">
                      {(() => {
                        const breakdown = getPaymentBreakdown(
                          Number(purchaseAmount) || 0,
                        );
                        return (
                          <>
                            <div className="flex justify-between items-center">
                              <span className="text-gray-400">
                                {t("chat.tokens.subtotal")}
                              </span>
                              <span className="text-white font-medium">
                                ${breakdown.subtotal.toFixed(2)}
                              </span>
                            </div>
                            <div className="flex justify-between items-center mt-1">
                              <span className="text-gray-400">
                                {breakdown.taxLabel}:
                              </span>
                              <span className="text-white font-medium">
                                ${breakdown.vat.toFixed(2)}
                              </span>
                            </div>
                            <div className="border-t border-white/[0.06] mt-2 pt-2">
                              <div className="flex justify-between items-center">
                                <span className="text-white font-semibold">
                                  {t("chat.tokens.total")}
                                </span>
                                <span className="text-[#DC569D] font-bold text-lg">
                                  ${breakdown.total.toFixed(2)}
                                </span>
                              </div>
                            </div>
                          </>
                        );
                      })()}
                    </div>

                    <button
                      onClick={() => setTokenPurchaseStep("select-gateway")}
                      disabled={isProcessingPayment}
                      className="w-full h-[52px] px-4 rounded-2xl bg-white/[0.06] text-gray-200 hover:bg-white/[0.1] hover:text-white active:scale-[0.98] transition-all disabled:opacity-50 mt-4"
                    >
                      {t("chat.tokens.back")}
                    </button>
                  </div>
                )}

                {selectedGateway === "crypto" && (
                  <div className="space-y-4">
                    <h3 className="text-white font-medium">
                      {t("chat.tokens.crypto-payment")}
                    </h3>

                    <OdeleiteCheckout
                      breakdown={getPaymentBreakdown(Number(purchaseAmount) || 0)}
                      onPaid={handleOdeleitePaid}
                      onFailed={handleOdeleiteFailed}
                    />

                    <button
                      onClick={() => setTokenPurchaseStep("select-gateway")}
                      disabled={isProcessingPayment}
                      className="w-full h-[52px] px-4 rounded-2xl bg-white/[0.06] text-gray-200 hover:bg-white/[0.1] hover:text-white active:scale-[0.98] transition-all disabled:opacity-50"
                    >
                      {t("chat.tokens.back")}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Success State */}
            {tokenPurchaseStep === "success" && (
              <div className="text-center space-y-6">
                <div className="w-16 h-16 bg-emerald-500/15 ring-1 ring-emerald-400/40 text-emerald-400 rounded-full flex items-center justify-center mx-auto">
                  <svg
                    className="w-8 h-8"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </div>

                <div>
                  <h3 className="text-white text-xl font-semibold mb-2">
                    {t("chat.tokens.success-title")}
                  </h3>
                  <p className="text-gray-300">
                    {calculateTokens(purchaseAmount)} {t("chat.tokens.success-desc")}
                  </p>
                </div>

                <div className="bg-white/[0.03] border border-white/[0.06] p-4 rounded-2xl space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">{t("chat.tokens.new-balance")}</span>
                    <span className="text-[#DC569D] font-semibold text-lg">
                      {Number(tokens).toLocaleString()} tokens
                    </span>
                  </div>
                </div>

                <button
                  onClick={handleCloseTokenModal}
                  className={`${BTN_GLOW} w-full flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  {t("chat.tokens.close")}
                </button>
              </div>
            )}

            {/* Error State */}
            {tokenPurchaseStep === "error" && (
              <div className="text-center space-y-6">
                <div className="w-16 h-16 bg-red-500/15 ring-1 ring-red-400/40 text-red-400 rounded-full flex items-center justify-center mx-auto">
                  <svg
                    className="w-8 h-8"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </div>

                <div>
                  <h3 className="text-white text-xl font-semibold mb-2">
                    {t("chat.tokens.failed")}
                  </h3>
                  <p className="text-gray-300 mb-4">{paymentMessage}</p>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => setTokenPurchaseStep("select-amount")}
                    className="flex-1 h-[52px] px-4 rounded-2xl bg-white/[0.06] text-gray-200 hover:bg-white/[0.1] hover:text-white active:scale-[0.98] transition-all"
                  >
                    {t("chat.tokens.try-again")}
                  </button>
                  <button
                    onClick={handleCloseTokenModal}
                    className={`${BTN_GLOW} flex-1`}
                  >
                    {t("chat.tokens.close")}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </Elements>,
    document.body,
  );
}
