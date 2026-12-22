export interface PolicySection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  listGroup?: { title: string; items: string[] }[];
  additionalText?: string;
}

export interface PolicyDocument {
  title: string;
  subtitle: string;
  meta: string;
  sections: PolicySection[];
}

export const deliveryPolicy: PolicyDocument = {
  title: "Delivery Policy",
  subtitle: "FreshChain Agricultural Ecosystem Platform",
  meta: "FreshChain Platform | ChainBuilders | Effective: 2025",
  sections: [
    {
      heading: "1. Our Delivery Commitment",
      paragraphs: [
        "FreshChain exists to make fresh, verified produce accessible to consumers across Nigeria — and that promise depends entirely on the reliability of how we get food from the farm to your door. We take delivery seriously because we know that a delayed or damaged order is not just an inconvenience — it is food that may no longer be fresh, and money that a farmer has already invested.",
        "This Delivery Policy explains how delivery works on FreshChain, what you can expect as a consumer, and what steps we take when things do not go as planned."
      ]
    },
    {
      heading: "2. Delivery Coverage",
      paragraphs: [
        "FreshChain currently operates across Lagos and select surrounding states, with coverage expanding continuously as the platform grows. When placing an order, the platform will automatically confirm whether delivery is available to your location before you complete your purchase. If your area is not yet covered, you will be notified and offered the option to be alerted when coverage reaches you."
      ]
    },
    {
      heading: "3. Delivery Timeframes",
      paragraphs: [
        "Delivery timeframes on FreshChain vary depending on your location, the type of produce ordered, and the availability of riders in your area. The estimated delivery time for your specific order is calculated and displayed clearly during checkout before you confirm your purchase."
      ],
      bullets: [
        "Standard urban delivery: 2 to 6 hours from order confirmation",
        "Peri-urban and extended area delivery: 6 to 24 hours from order confirmation",
        "Pre-scheduled delivery: consumers can select a preferred delivery window at checkout"
      ],
      additionalText: "These are estimated timeframes and may be affected by road conditions, weather, or exceptionally high order volumes. We will notify you through the app if your delivery is running significantly late."
    },
    {
      heading: "4. Real-Time Order Tracking",
      paragraphs: [
        "From the moment a rider is assigned to your order, you can track your delivery in real time through your FreshChain consumer dashboard. The tracking system shows you:"
      ],
      bullets: [
        "When your order has been confirmed by the farmer",
        "When a rider has been assigned and has picked up your order",
        "The current location of your rider on the way to you",
        "Estimated time of arrival updated continuously",
        "Confirmation when your order has been marked as delivered"
      ]
    },
    {
      heading: "5. Delivery Fees",
      paragraphs: [
        "Delivery fees on FreshChain are calculated based on the distance between the farm and your delivery address, and the size and weight of your order. The exact delivery fee applicable to your order is shown clearly during the checkout process before you make any payment. There are no hidden fees added after checkout.",
        "FreshChain periodically runs promotional periods during which delivery fees may be reduced or waived for eligible orders. These promotions are announced through the platform and are subject to their own specific terms."
      ]
    },
    {
      heading: "6. Failed and Unsuccessful Deliveries",
      paragraphs: [
        "A delivery is considered unsuccessful if our rider is unable to reach you due to an incorrect address, an inaccessible location, or your unavailability at the time of delivery. If this happens:"
      ],
      bullets: [
        "The rider will attempt to contact you via phone before marking the delivery as failed",
        "If contact cannot be made, the order will be returned to the pick-up point",
        "A redelivery can be arranged but may incur an additional delivery fee",
        "If perishable goods spoil as a result of a failed delivery caused by your unavailability, FreshChain will not be liable for the loss"
      ]
    },
    {
      heading: "7. Damaged, Spoiled, or Incorrect Orders",
      paragraphs: [
        "We hold our farmers and riders to high standards of quality and care, but we acknowledge that issues can occur. If your order arrives damaged, spoiled, or significantly different from what was listed on the platform, here is what to do:"
      ],
      bullets: [
        "Report the issue within 2 hours of delivery through your consumer dashboard",
        "Upload a clear photograph of the product as received",
        "Provide a brief description of the problem"
      ],
      additionalText: "Our support team will review your report within 24 hours and contact you with a resolution. Eligible cases will receive a replacement order or a full refund to your FreshChain wallet or original payment method. Reports made more than 2 hours after delivery, or where the damage occurred after delivery due to improper handling, will not be eligible for a refund."
    },
    {
      heading: "8. Rider Conduct",
      paragraphs: [
        "Every rider on FreshChain is verified before they are permitted to make deliveries. We expect all riders to be professional, respectful, and punctual. If a rider behaves in a way that is rude, threatening, or dishonest during a delivery, we ask that you report it immediately through the platform so we can investigate and take appropriate action."
      ]
    },
    {
      heading: "9. Special Handling — Perishable Goods",
      paragraphs: [
        "Because FreshChain deals primarily in fresh agricultural produce, we apply special attention to how perishable goods are handled during delivery. Our riders are trained to handle produce carefully, and our logistics system prioritises deliveries of highly perishable items to ensure they arrive in the freshest possible condition.",
        "For orders that require temperature-controlled storage during transit, FreshChain works with partner cold storage facilities and uses insulated delivery packaging wherever available."
      ]
    },
    {
      heading: "10. Contact & Support",
      paragraphs: [
        "If you have any questions about a current or past delivery, or if you need to report an issue, please use the Help & Support section within the FreshChain platform. Our support team is available to assist you every day of the week."
      ],
      additionalText: "FreshChain — freshchain.africa"
    }
  ]
};

export const privacyPolicy: PolicyDocument = {
  title: "Privacy Policy",
  subtitle: "FreshChain Agricultural Ecosystem Platform",
  meta: "FreshChain Platform | ChainBuilders | Effective: 2025",
  sections: [
    {
      heading: "1. Introduction",
      paragraphs: [
        "FreshChain is committed to protecting the privacy of every person who uses our platform, whether you are a farmer listing your produce, a consumer ordering fresh food, a rider delivering orders, or an agro agent supporting your community. This Privacy Policy explains in plain terms what information we collect about you, why we collect it, how we use it, who we share it with, and what rights you have over your own data.",
        "By creating an account or using any part of the FreshChain platform, you are agreeing to the practices described in this policy. We encourage you to read it carefully. If anything is unclear, you are welcome to contact us directly."
      ]
    },
    {
      heading: "2. Information We Collect",
      paragraphs: [
        "We collect information in two main ways — information you give us directly, and information we collect automatically when you use the platform."
      ],
      listGroup: [
        {
          title: "Information You Provide to Us",
          items: [
            "Your full name, email address, and phone number when you register an account",
            "Your location information, including your farm address or delivery address",
            "Government-issued identification documents submitted for identity verification",
            "Photographs of your produce uploaded to the marketplace",
            "Bank account or mobile money details provided for payment purposes",
            "Messages sent through the platform's chat or support system",
            "Feedback, ratings, and reviews submitted for products or deliveries"
          ]
        },
        {
          title: "Information We Collect Automatically",
          items: [
            "Your device type, operating system, and browser information",
            "Your IP address and approximate location based on network data",
            "Pages you visit on FreshChain and actions you take on the platform",
            "Time and date of your logins and activity sessions",
            "Transaction data including order history, payment amounts, and delivery records"
          ]
        }
      ]
    },
    {
      heading: "3. How We Use Your Information",
      paragraphs: [
        "We only use the information we collect for purposes that are directly connected to running the FreshChain platform and serving you well. We do not use your data for purposes unrelated to the services we provide."
      ],
      bullets: [
        "To create and manage your account on the platform",
        "To process orders, coordinate deliveries, and handle payments securely",
        "To verify your identity as a farmer, rider, or agro agent",
        "To provide you with updates about your orders, deliveries, and account activity",
        "To personalise your experience — including product recommendations and health tips relevant to your preferences",
        "To detect and prevent fraud, abuse, and unauthorised access",
        "To improve the platform based on how users interact with it",
        "To build your Farmer Financial Passport from your verified transaction history",
        "To comply with legal and regulatory requirements applicable in Nigeria"
      ]
    },
    {
      heading: "4. How We Share Your Information",
      paragraphs: [
        "FreshChain does not sell your personal information to anyone. We share your data only in the limited circumstances described below, and only to the extent necessary."
      ],
      bullets: [
        "With delivery riders, so they can fulfil your orders accurately",
        "With payment processors, to complete transactions securely on your behalf",
        "With verified partner cold storage facilities, where your produce is being stored",
        "With government or regulatory authorities, if required by law or court order",
        "With our technology service providers who help us run the platform, under strict data protection agreements"
      ],
      additionalText: "In all cases where we share data with third parties, we require them to handle your information with the same level of care and security that we apply ourselves."
    },
    {
      heading: "5. Data Security",
      paragraphs: [
        "We take the security of your personal information seriously. FreshChain uses industry-standard security measures to protect your data from unauthorised access, loss, or misuse. These measures include end-to-end encryption for payment transactions, two-factor authentication for account access, secure cloud storage with restricted access controls, and regular security audits of our systems and infrastructure.",
        "No system can guarantee absolute security, but we continually work to maintain the highest standards we can achieve. If we ever become aware of a breach that may affect your data, we will notify you promptly and take immediate steps to address it."
      ]
    },
    {
      heading: "6. Your Rights",
      paragraphs: [
        "You have rights over your personal data, and we respect them. At any time, you can:"
      ],
      bullets: [
        "Request a copy of the personal information we hold about you",
        "Ask us to correct any information that is inaccurate or out of date",
        "Request that we delete your account and personal data from our systems",
        "Withdraw your consent to certain uses of your data",
        "Ask us to restrict how we use your data while a concern is being investigated"
      ],
      additionalText: "To exercise any of these rights, contact us through the support section of the platform. We will respond to all requests within 14 working days."
    },
    {
      heading: "7. Data Retention",
      paragraphs: [
        "We keep your personal information for as long as your account is active and for a reasonable period afterward to meet legal and operational obligations. Transaction records may be retained for up to seven years in accordance with Nigerian financial regulations. If you delete your account, your personal data will be removed from our systems within 30 days, except where retention is legally required."
      ]
    },
    {
      heading: "8. Cookies",
      paragraphs: [
        "FreshChain uses cookies — small text files stored on your device — to keep you logged in between sessions, remember your preferences, analyse how the platform is being used, and improve the experience for all users. You can manage or disable cookies through your browser settings. Disabling essential cookies may limit your ability to use certain features of the platform."
      ]
    },
    {
      heading: "9. Children's Privacy",
      paragraphs: [
        "FreshChain is not intended for use by anyone under the age of 18. We do not knowingly collect personal information from minors. If we become aware that a minor has created an account, we will remove it promptly."
      ]
    },
    {
      heading: "10. Changes to This Policy",
      paragraphs: [
        "We may update this Privacy Policy from time to time as the platform evolves or as legal requirements change. When we make significant changes, we will notify you through the platform or by email. The updated policy will show a revised effective date at the top. Your continued use of FreshChain after any changes are published means you accept the updated policy."
      ]
    },
    {
      heading: "11. Contact Us",
      paragraphs: [
        "If you have questions, concerns, or requests relating to this Privacy Policy or how we handle your data, please reach out to us through the Help & Support section within the FreshChain platform."
      ],
      additionalText: "FreshChain — freshchain.africa"
    }
  ]
};

export const refundPolicy: PolicyDocument = {
  title: "Return & Refund Policy",
  subtitle: "FreshChain Agricultural Ecosystem Platform",
  meta: "FreshChain Platform | ChainBuilders | Effective: 2025",
  sections: [
    {
      heading: "1. Our Commitment to You",
      paragraphs: [
        "At FreshChain, we want every order to arrive fresh, correct, and worth every naira you spent. We work hard to maintain high standards across our farmer listings, our logistics, and our delivery process. But we also know that things do not always go perfectly, and when they do not, we want to make it right quickly and fairly.",
        "This Return and Refund Policy sets out the situations in which you are entitled to a refund, how to request one, how we process it, and what falls outside our refund coverage."
      ]
    },
    {
      heading: "2. When You Are Entitled to a Refund",
      paragraphs: [
        "You are eligible to request a refund in the following situations:"
      ],
      bullets: [
        "You received produce that is visibly spoiled, rotten, or unfit for consumption",
        "The wrong product was delivered — for example, you ordered tomatoes and received onions",
        "The quantity delivered was significantly less than what you paid for",
        "Your order did not arrive within the delivery window and you were not notified of a delay",
        "The product delivered is significantly different in quality from how it was described in the listing"
      ],
      additionalText: "In all cases, your report must be submitted within 2 hours of delivery to be considered eligible. Reports submitted after this window will generally not qualify for a refund, as we are unable to verify the condition of the product after that time has passed."
    },
    {
      heading: "3. Products We Cannot Accept Returns On",
      paragraphs: [
        "Because FreshChain deals in perishable fresh agricultural produce, we are unable to accept physical returns of food items in any circumstance. Instead of returning goods, you simply report the issue through the app and we assess your case based on the evidence you provide."
      ]
    },
    {
      heading: "4. How to Request a Refund",
      paragraphs: [
        "Requesting a refund on FreshChain is straightforward. Follow these steps:"
      ],
      bullets: [
        "Open your FreshChain app or website and go to your Order History",
        "Find the order in question and select Report a Problem",
        "Choose the reason that best describes your issue",
        "Upload one or more clear photographs of the product as you received it",
        "Add a brief written description of what went wrong",
        "Submit your request — you will receive a confirmation immediately"
      ],
      additionalText: "Our support team will review your submission within 24 hours and respond with either an approval, a request for additional information, or an explanation of why the request does not qualify."
    },
    {
      heading: "5. How Refunds Are Processed",
      paragraphs: [
        "When a refund is approved, we will process it within 3 to 5 business days. Refunds are returned to you in one of the following ways depending on your preference and the original payment method:"
      ],
      bullets: [
        "To your FreshChain wallet — the fastest option, typically processed within 24 hours of approval",
        "To your original payment method — bank transfer or mobile money, processed within 3 to 5 business days"
      ],
      additionalText: "We will notify you through the app when your refund has been processed. If you do not receive it within the stated timeframe, please contact our support team."
    },
    {
      heading: "6. Situations Where Refunds Are Not Issued",
      paragraphs: [
        "We are not able to process refunds in the following circumstances:"
      ],
      bullets: [
        "The refund request is submitted more than 2 hours after delivery",
        "The produce was in acceptable condition at delivery but was damaged afterward due to improper storage or handling on your part",
        "The issue is based on a personal change of preference rather than a genuine product problem",
        "You were unavailable to receive the delivery and the produce spoiled as a result",
        "The order was delivered to the correct address and matches the listing description, but you are dissatisfied with the natural variation in appearance of fresh produce"
      ]
    },
    {
      heading: "7. Cancelled Orders",
      paragraphs: [
        "If you need to cancel an order, cancellations made before the farmer confirms the order will receive a full refund automatically. Cancellations made after the farmer has confirmed but before a rider has been assigned may receive a partial refund at our discretion. Once a rider has picked up your order, cancellation is no longer possible and no refund will be issued."
      ]
    },
    {
      heading: "8. Disputes",
      paragraphs: [
        "If you are not satisfied with the outcome of your refund request, you can escalate the matter through the Dispute Resolution section of the FreshChain support system. A senior support administrator will review the case independently and issue a final decision within 48 hours."
      ]
    },
    {
      heading: "9. Contact",
      paragraphs: [
        "For all refund queries or to follow up on a submitted request, please use the Help & Support section within the FreshChain platform. We are here to help you every step of the way."
      ],
      additionalText: "FreshChain — freshchain.africa"
    }
  ]
};

export const termsPolicy: PolicyDocument = {
  title: "Terms and Conditions",
  subtitle: "FreshChain Agricultural Ecosystem Platform",
  meta: "FreshChain Platform | ChainBuilders | Effective: 2025",
  sections: [
    {
      heading: "1. Acceptance of Terms",
      paragraphs: [
        "These Terms and Conditions govern your use of the FreshChain platform, including its website, mobile application, and all associated services. By registering an account or using any part of the platform, you confirm that you have read, understood, and agreed to be bound by these terms in full.",
        "If you do not agree with any part of these terms, you should not use the platform. FreshChain reserves the right to update these terms at any time, and your continued use of the platform following any update constitutes your acceptance of the revised terms."
      ]
    },
    {
      heading: "2. Eligibility",
      paragraphs: [
        "To use FreshChain, you must be at least 18 years of age. By creating an account, you confirm that the information you provide is accurate and that you have the legal capacity to enter into a binding agreement. FreshChain reserves the right to verify your identity and to refuse or terminate accounts that do not meet eligibility requirements."
      ]
    },
    {
      heading: "3. Account Responsibilities",
      paragraphs: [
        "You are responsible for maintaining the confidentiality of your account login credentials. You must not share your password with anyone or allow another person to use your account. Any activity that takes place under your account is your responsibility.",
        "If you believe your account has been accessed without your authorisation, you must notify us immediately through the support section of the platform so we can take appropriate action."
      ]
    },
    {
      heading: "4. Farmer Obligations",
      paragraphs: [
        "Farmers who list produce on FreshChain agree to the following standards without exception:"
      ],
      bullets: [
        "All products listed must be genuine, accurately described, and available for sale at the time of listing",
        "Product photographs must be authentic images of the actual produce being sold",
        "Prices must be set in good faith and must not be manipulated to deceive consumers",
        "Farmers must fulfil confirmed orders promptly and in full",
        "Any produce that has spoiled, been contaminated, or is otherwise unfit for consumption must not be listed on the platform",
        "Farmers must not engage in any activity designed to circumvent the platform's payment or commission system"
      ]
    },
    {
      heading: "5. Consumer Obligations",
      paragraphs: [
        "Consumers who order produce through FreshChain agree to the following:"
      ],
      bullets: [
        "Payment must be made in good faith at the time of placing an order",
        "Delivery addresses must be accurate and reachable",
        "Consumers must be available to receive and confirm their orders within a reasonable time",
        "False delivery disputes, fraudulent refund claims, or dishonest reviews are strictly prohibited and will result in account suspension"
      ]
    },
    {
      heading: "6. Rider Obligations",
      paragraphs: [],
      bullets: [
        "Riders must handle all deliveries with care and professionalism",
        "Riders must not tamper with, open, or damage any order in their possession",
        "Riders must maintain accurate delivery status updates throughout the delivery process",
        "Conduct that is threatening, abusive, or dishonest toward farmers or consumers will result in immediate suspension"
      ]
    },
    {
      heading: "7. Prohibited Activities",
      paragraphs: [
        "The following activities are strictly prohibited on FreshChain and will result in permanent account termination:"
      ],
      bullets: [
        "Fraud, impersonation, or misrepresentation of any kind",
        "Listing counterfeit, stolen, or prohibited goods on the marketplace",
        "Harassment, abuse, or threatening behaviour toward other users",
        "Attempting to manipulate ratings, reviews, or demand data",
        "Using the platform to facilitate any transaction that is illegal under Nigerian law",
        "Attempting to reverse-engineer, scrape, or interfere with the platform's systems"
      ]
    },
    {
      heading: "8. Payments and Commissions",
      paragraphs: [
        "All transactions on FreshChain are processed through our secure payment system. Funds from consumer payments are held in escrow until delivery is confirmed, at which point they are released to the farmer minus FreshChain's service commission. The current commission rate is displayed in the platform settings and may be updated with prior notice to users.",
        "FreshChain is not responsible for delays caused by third-party payment processors, bank transfer failures, or network issues outside our control."
      ]
    },
    {
      heading: "9. Intellectual Property",
      paragraphs: [
        "All content on FreshChain — including the platform name, logo, design, code, written content, and features — is the intellectual property of FreshChain and the ChainBuilders team. You may not copy, reproduce, modify, or distribute any part of the platform without our written permission.",
        "By uploading content to FreshChain — such as product photos or review text — you grant us a non-exclusive licence to display and use that content for the purposes of operating the platform."
      ]
    },
    {
      heading: "10. Limitation of Liability",
      paragraphs: [
        "FreshChain provides the platform on an as-is basis and makes no guarantees about uninterrupted service, the accuracy of AI-generated recommendations, or the conduct of individual users. We are not liable for losses arising from user misconduct, delivery failures caused by third parties, natural disasters, network outages, or events beyond our reasonable control.",
        "Our maximum liability to any user for any claim arising from use of the platform is limited to the value of the transaction directly involved in the claim."
      ]
    },
    {
      heading: "11. Termination",
      paragraphs: [
        "FreshChain reserves the right to suspend or permanently terminate any account at any time if the account holder is found to be in violation of these terms, engaging in fraudulent activity, or behaving in a way that harms other users or the platform itself. Where possible, we will notify you before taking such action and give you an opportunity to respond."
      ]
    },
    {
      heading: "12. Governing Law",
      paragraphs: [
        "These Terms and Conditions are governed by the laws of the Federal Republic of Nigeria. Any disputes arising from the use of this platform that cannot be resolved through our internal process will be subject to the jurisdiction of Nigerian courts."
      ]
    },
    {
      heading: "13. Contact",
      paragraphs: [
        "For any questions or concerns relating to these Terms and Conditions, please reach out through the Help & Support section within the FreshChain platform."
      ],
      additionalText: "FreshChain — freshchain.africa"
    }
  ]
};

export interface TeamMember {
  name: string;
  role: string;
  bio: string;
}

export interface AboutDocument {
  title: string;
  subtitle: string;
  meta: string;
  whoWeAre: string[];
  mission: string;
  story: string[];
  whatMakesUsDifferent: string[];
  values: { title: string; text: string }[];
  team: TeamMember[];
  impactGoals: string[];
}

export const aboutDoc: AboutDocument = {
  title: "FreshChain",
  subtitle: "About Page — Content Document",
  meta: "FreshChain Platform | ChainBuilders | 2025",
  whoWeAre: [
    "FreshChain is an AI-powered agricultural ecosystem built by a team of young Nigerians who got tired of watching a broken system hurt the people who deserve better. We are ChainBuilders — five students who came together with one shared belief: that technology, applied thoughtfully, can fix how Africa feeds itself.",
    "We are not a food delivery company. We are not just a marketplace. FreshChain is a complete digital ecosystem that connects smallholder farmers directly to consumers, cuts out unnecessary middlemen, reduces food waste, and creates real economic opportunity for everyone in the supply chain — from the farmer in Ogun State to the rider in Lagos to the family buying fresh tomatoes for dinner."
  ],
  mission: "To rebuild Africa's food supply chain from the ground up — making it fairer for farmers, more transparent for consumers, and more sustainable for the planet.",
  story: [
    "FreshChain started with a simple observation. Every day in Nigeria, farmers work incredibly hard and still earn almost nothing. Consumers pay inflated prices for food of unknown quality. And somewhere in between, up to 40 percent of the harvest quietly rots away — wasted before it ever reaches a plate.",
    "We asked ourselves one question: what if technology could eliminate that gap entirely?",
    "That question became FreshChain. We built a platform where farmers list their produce directly, consumers order with confidence, riders deliver efficiently, and artificial intelligence works quietly in the background — predicting demand, detecting crop disease, suggesting fair prices, and connecting every part of the chain that was previously broken."
  ],
  whatMakesUsDifferent: [
    "Most platforms solve one part of the problem. FreshChain solves all of them together.",
    "We built for the farmer who does not have a smartphone — our USSD system works on any basic phone. We built for the consumer who wants to know exactly where their food came from — our traceability system shows the full journey from farm to door. We built for the rural young person looking for work — our Agro Agent and Rider networks create real employment. And we built for the family that cannot afford to waste money on food that goes bad — our Rescue Food Marketplace makes near-expiry produce available at prices that work for everyone."
  ],
  values: [
    { title: "Fairness", text: "Every farmer deserves a fair price for their work. Every consumer deserves to know what they are paying for." },
    { title: "Inclusion", text: "FreshChain is built for everyone, not just people with the latest smartphone or the fastest internet connection." },
    { title: "Transparency", text: "From farm to table, every step of the food journey should be visible and verifiable." },
    { title: "Innovation", text: "We use AI, data, and modern technology not because it sounds impressive, but because it genuinely solves real problems." },
    { title: "Impact", text: "We measure our success not just in revenue, but in how many farmers earned more, how much food waste was prevented, and how many families ate better because of what we built." }
  ],
  team: [
    { name: "Akintaju Israel Damilola", role: "Team Lead & Product Strategy", bio: "The mind behind FreshChain's vision and direction. Combines a background in Chemical and Polymer Engineering with a passion for technology and problem-solving." },
    { name: "Adegbola Johnbeulah Boluwatife", role: "UI/UX Design", bio: "Responsible for making FreshChain feel as good as it works. Believes that great design is what turns a useful tool into one people actually want to use." },
    { name: "Ojikutu Imran Shina-Ayomi", role: "AI & Research", bio: "The data and intelligence behind the platform. Ensures that every AI feature on FreshChain is grounded in real research and built to actually help farmers and consumers." },
    { name: "Ogbonna David Chidera", role: "Lead Developer", bio: "The one who turns ideas into reality. Builds and maintains everything that runs beneath the surface of the platform." },
    { name: "Ogeleka David Abbiebuke", role: "Business & Operations", bio: "Keeps the platform sustainable and scalable. Focuses on the business model, partnerships, and making sure FreshChain outlasts the hackathon." }
  ],
  impactGoals: [
    "Reduce post-harvest losses for Nigerian farmers by up to 35 percent",
    "Help farmers earn significantly more by removing middlemen from the equation",
    "Create jobs through our Agro Agent and Rider networks across Nigeria",
    "Make fresh, nutritious food more affordable and accessible for all income levels",
    "Build financial identities for millions of previously unbanked smallholder farmers",
    "Address five United Nations Sustainable Development Goals simultaneously"
  ]
};

export const cookiePolicy: PolicyDocument = {
  title: "Cookie Policy",
  subtitle: "FreshChain Agricultural Ecosystem Platform",
  meta: "FreshChain Platform | ChainBuilders | Effective: 2025",
  sections: [
    {
      heading: "1. What Are Cookies",
      paragraphs: [
        "Cookies are small text files that are placed on your device — your phone, tablet, or computer — when you visit a website or use a web-based application. They are widely used across the internet to make websites work more efficiently, to remember your preferences, and to give website operators useful information about how their platforms are being used.",
        "Cookies are not harmful. They cannot run programmes, carry viruses, or access other files on your device. They simply store small pieces of information that help the platform work better for you."
      ]
    },
    {
      heading: "2. How FreshChain Uses Cookies",
      paragraphs: [
        "FreshChain uses cookies for several important purposes, all of which are designed to make your experience on the platform smoother, safer, and more personalised."
      ],
      listGroup: [
        {
          title: "Essential Cookies",
          items: [
            "Keeping you logged in during your session so you do not have to sign in with every page",
            "Maintaining your session security to prevent unauthorised access",
            "Storing items in your cart as you browse the marketplace"
          ]
        },
        {
          title: "Performance and Analytics Cookies",
          items: [
            "Tracking which marketplace categories receive the most views",
            "Identifying pages where users encounter errors or leave unexpectedly",
            "Measuring the overall performance of the platform across different devices"
          ]
        },
        {
          title: "Preference Cookies",
          items: [
            "Remembering your preferred language if you switch from English to a local language",
            "Saving your location settings for faster product search and delivery estimates",
            "Remembering your notification preferences"
          ]
        },
        {
          title: "Third-Party Cookies",
          items: [
            "Payment processors such as Flutterwave may set cookies to secure your transaction",
            "Map services used for delivery tracking may set cookies to load location data",
            "Analytics tools we use to monitor platform performance may set their own tracking cookies"
          ]
        }
      ]
    },
    {
      heading: "3. Managing and Disabling Cookies",
      paragraphs: [
        "You have control over how cookies are used on your device. Most web browsers allow you to view, manage, and delete cookies through their settings menus. You can also set your browser to block cookies from being placed in the first place.",
        "However, please be aware that disabling essential cookies will significantly affect your ability to use FreshChain. Features such as staying logged in, completing purchases, and accessing your dashboard depend on these cookies being active. We recommend that you only disable non-essential cookies if you have a specific reason to do so.",
        "Instructions for managing cookies are available in the help sections of all major browsers including Chrome, Firefox, Safari, and Edge."
      ]
    },
    {
      heading: "4. Cookie Duration",
      paragraphs: [
        "Different cookies stay on your device for different lengths of time depending on their purpose."
      ],
      bullets: [
        "Session cookies — these are temporary and are automatically deleted when you close your browser",
        "Persistent cookies — these remain on your device for a set period, usually between 30 days and 12 months, unless you delete them manually"
      ],
      additionalText: "We regularly review the cookies we use to ensure they are not kept longer than necessary."
    },
    {
      heading: "5. Updates to This Policy",
      paragraphs: [
        "We may update this Cookie Policy from time to time as the platform evolves or as regulations change. When we make significant changes, we will notify you through the platform. The effective date at the top of this document will always reflect when it was last updated."
      ]
    },
    {
      heading: "6. Contact Us",
      paragraphs: [
        "If you have any questions about how FreshChain uses cookies or about this policy, please reach out through the Help & Support section within the platform."
      ],
      additionalText: "FreshChain — freshchain.africa"
    }
  ]
};
