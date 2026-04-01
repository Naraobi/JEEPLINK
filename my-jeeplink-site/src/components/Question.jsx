import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Question.css";
import coverpage from '../assets/question.png';

const faqs = [
  { id: 1, question: "What is JeepLink and how does it work?" },
  { id: 2, question: "How accurate are the fare estimates" },
  { id: 3, question: " Does Jeeplink track real-time jeepney locations" },
  { id: 4, question: "How are the jeepney fares calculated?" },
  { id: 5, question: "Does Jeeplink support student or senior discounts?" },
  { id: 6, question: " How often is the data updated?" },
  { id: 7, question: "Can I suggest corrections or report errors?" },
  { id: 8, question: "What areas does Jeeplink cover?" },
  { id: 9, question: "Is an account required to use Jeeplink?" },
  { id: 10, question: "How do I create an account?" },
  { id: 11, question: "Can I use Jeeplink on my phone?" },
  { id: 12, question: "How does Jeeplink calculate distance?" },
  { id: 13, question: "Who can benefit from Jeeplink?" },
  { id: 14, question: "Why should I use Jeeplink?" },
  { id: 15, question: "Is Jeeplink available outside Cebu?" },

];

const answers = {
  1: "JeepLink is a digital guide designed to help Cebu commuters search for destinations, discover available jeepney routes, and calculate and accurate fare.",
  2: "Fare estimates are based on LTFRB-approved base fares and common jeepney fare practices, including rounding.",
  3: "No, Jeeplink does not use real-time GPS tracking. It provides route-based estimates and common travel paths.",
  4: "Jeepney fares are calculated based on distance. The base fare covers the first 4 km, and an additional charge applies per km beyond that.",
  5: "Yes, users can toggle options to apply student, senior citizen, or PWD discounts when viewing fares.",
  6: "Route and fare data are updated periodically to reflect changes based on official and observed commuting patterns.",
  7: "Yes, users can provide feedback or report incorrect route or fare information through the app.",
  8: "Jeeplink currently focuses on jeepney routes within Cebu.",
  9: "No, basic features can be used without an account, but login is required for saving preferences and premium features.",
  10: "Users can sign up using their email, username, password, or Google sign-in.",
  11: "Yes, Jeeplink is designed for both mobile and desktop users. .",
  12: "Distance estimates are based on common jeepney routes and coverage, not exact GPS measurements.",
  13: "Students, workers, tourists, and daily commuters who rely on jeepneys can benefit from using Jeeplink.",
  14: "Jeeplink helps you quickly find jeepney routes, saving time and reducing confusion when commuting.",
  15: "Currently, Jeeplink is focused on Cebu routes, but future expansion is possible",
};

function Question() {
  const [openId, setOpenId] = useState(null);
  const [search, setSearch] = useState("");
  const navigate = useNavigate();   

  const filtered = faqs.filter((f) =>
    f.question.toLowerCase().includes(search.toLowerCase())
  );

  const toggle = (id) => setOpenId(openId === id ? null : id);

  return (
    <div className="faq-page">

      {/* Header: left = title + search, right = image */}
      <div className="faq-header">
        <div className="faq-header-left">
          <h1 className="faq-title">Frequently Asked Questions</h1>
          <div className="search-bar">
            <span className="search-icon">🔍</span>
            <input
              type="text"
              placeholder="Search for answers..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        <img src={coverpage} alt="FAQ illustration" className="faq-illustration" />
      </div>

      {/* FAQ Accordion — white card with shadow */}
      <div className="faq-card">
        <div className="faq-list">
          {filtered.length === 0 ? (
            <div className="no-results">No results found for "{search}"</div>
          ) : (
            filtered.map((faq) => (
              <div className="faq-item" key={faq.id}>
                <button
                  className={`faq-trigger${openId === faq.id ? " open" : ""}`}
                  onClick={() => toggle(faq.id)}
                  aria-expanded={openId === faq.id}
                >
                  <span className="faq-num">{faq.id}</span>
                  <span className="faq-q">{faq.question}</span>
                  <span className="faq-icon">{openId === faq.id ? "−" : "+"}</span>              
                    </button>
                <div className={`faq-answer${openId === faq.id ? " open" : ""}`}>
                  <p>{answers[faq.id]}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    <div className="faq-cta">
      <h2 className="faq-cta-title">Still have a question?</h2>
      <button
          className="faq-cta-btn"
          onClick={() => navigate("/contact")}    // ← add this
        >
          Contact Us
        </button>
            </div>
    </div>
  );
}

export default Question;