import { Icon, LogoMark } from "@/components/ui/Icon";

export function PhoneMockup() {
  return (
    <div className="phone">
      <div className="notch" />
      <div className="scr">
        <div className="sb">
          <span>9:41</span>
          <span>●●● 5G</span>
        </div>
        <div style={{ padding: "14px 16px", display: "grid", gap: 12 }}>
          <div className="row between">
            <div className="row" style={{ gap: 8 }}>
              <span className="avatar" style={{ width: 30, height: 30, fontSize: 11 }}>
                AO
              </span>
              <b>Hi, Ada</b>
            </div>
            <Icon name="bell" />
          </div>
          <div className="balance" style={{ padding: 16, borderRadius: 20 }}>
            <div style={{ fontSize: 12, opacity: 0.8 }}>Total balance</div>
            <div style={{ font: "800 28px/1.1 var(--display)" }}>$4,286.40</div>
            <div style={{ fontSize: 12, opacity: 0.8 }}>≈ ₦6,849,667.00</div>
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4,1fr)",
              gap: 6,
              textAlign: "center",
              fontSize: 11,
              fontWeight: 600,
            }}
          >
            {["Buy", "Sell", "Send", "Swap"].map((label) => (
              <div key={label}>
                <div
                  style={{
                    height: 38,
                    borderRadius: 12,
                    background: "var(--surface)",
                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  <Icon
                    name={
                      label === "Buy"
                        ? "plus"
                        : label === "Sell"
                          ? "minus"
                          : label.toLowerCase()
                    }
                  />
                </div>
                {label}
              </div>
            ))}
          </div>
          <div style={{ fontWeight: 700 }}>Assets</div>
          <div className="list" style={{ fontSize: 12 }}>
            <div className="li" style={{ padding: "7px 0" }}>
              <span className="coin sm c-usdt">T</span>
              <div className="grow">
                <div className="t">USDT</div>
                <div className="s">2,140.00</div>
              </div>
              <b className="num">$2,140.00</b>
            </div>
            <div className="li" style={{ padding: "7px 0" }}>
              <span className="coin sm c-btc">₿</span>
              <div className="grow">
                <div className="t">Bitcoin</div>
                <div className="s">0.0182</div>
              </div>
              <b className="num">$1,754.84</b>
            </div>
            <div className="li" style={{ padding: "7px 0" }}>
              <span className="coin sm c-usd">$</span>
              <div className="grow">
                <div className="t">USD account</div>
                <div className="s">Virtual account</div>
              </div>
              <b className="num">$391.56</b>
            </div>
          </div>
        </div>
      </div>
      <span style={{ display: "none" }}>
        <LogoMark />
      </span>
    </div>
  );
}

export function VirtualCardsVisual() {
  return (
    <div className="vcards-stage">
      <div className="vcard" style={{ transform: "rotate(-6deg)" }}>
        <div className="row between">
          <span className="logo" style={{ color: "#fff", fontSize: 18 }}>
            <LogoMark size={28} /> bitajo
          </span>
          <span style={{ fontWeight: 700 }}>Virtual</span>
        </div>
        <div className="pan">5399 •••• •••• 2041</div>
        <div className="row between small">
          <span>ADA OKAFOR</span>
          <span>VISA</span>
        </div>
      </div>
      <div className="vcard ink vcards-offset">
        <div className="row between">
          <span className="logo" style={{ color: "#fff", fontSize: 18 }}>
            <LogoMark size={28} /> bitajo
          </span>
          <span style={{ fontWeight: 700 }}>USD</span>
        </div>
        <div className="pan">4111 •••• •••• 7720</div>
        <div className="row between small">
          <span>ADA OKAFOR</span>
          <span>MASTERCARD</span>
        </div>
      </div>
    </div>
  );
}
