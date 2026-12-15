// FAQ data — single source of truth. The /faq page renders this exact text and
// the layout renders FAQPage JSON-LD from it, so they always match.
export type FaqGroup = {
  heading: string;
  items: { q: string; a: string }[];
};

export const FAQ_GROUPS: FaqGroup[] = [
  {
    heading: 'What the app does',
    items: [
      {
        q: 'Is Tradie-QuoteTool really free?',
        a: 'Yes. There are no fees, no subscriptions and no payments taken through the app. It gives estimates only.',
      },
      {
        q: 'What does the app actually do?',
        a: 'You set your business details and rates once, build itemised estimates in minutes, and share them as a link. Customers can also send you job requests through your own public page.',
      },
      {
        q: 'Does it send quotes to my customers for me?',
        a: 'No. When you send a quote you get a share link plus a ready-to-paste message. You send it from your own phone or mail app, so it comes from your number and your email.',
      },
      {
        q: 'Is there AI in the app?',
        a: 'No. Everything is plain maths and your own numbers. There is no AI chat and no AI-generated content.',
      },
    ],
  },
  {
    heading: 'How quoting works',
    items: [
      {
        q: 'What is the difference between an estimate and a quote?',
        a: 'In this app, everything is an estimate — a clear, itemised figure based on what you know at the time. It is not a fixed-price contract. Every estimate carries the line "Estimate only. Final price may change after inspection."',
      },
      {
        q: 'How does GST work?',
        a: 'If you tick that you are GST registered in your settings, the app adds your GST percent on top of the subtotal. If you are not registered, no GST line appears.',
      },
      {
        q: 'What is the materials markup for?',
        a: 'Many tradies add a percentage on top of materials to cover their time picking up, handling and warrantying parts. You set the percent once in your business settings, and choose which lines it applies to.',
      },
      {
        q: 'Can customers accept a quote online?',
        a: 'Yes. Every quote gets a share link. Your customer opens it, sees the itemised estimate, and can tap Accept or Decline. Their choice, the time and any comment show in your Quotes list.',
      },
      {
        q: 'How do customers send me job requests?',
        a: 'You get a public page with your business details and a job request form. Share that link — requests land in your Job requests inbox, where you can add notes, change the status, and start a quote from them.',
      },
    ],
  },
  {
    heading: 'Privacy and your data',
    items: [
      {
        q: 'What data does the app store?',
        a: 'Your account details, the business details and rates you enter, the quotes you create, job requests your customers send, and feedback messages. The Privacy Policy lists it all.',
      },
      {
        q: "Do you sell my data or my customers' data?",
        a: 'No. Data is used only to run the service. There are no advertising trackers.',
      },
      {
        q: 'Can I get my data deleted?',
        a: 'Yes. You can delete quotes and rate items yourself at any time. To delete your account and everything linked to it, ask us through the Contact page.',
      },
    ],
  },
  {
    heading: 'Problems and contact',
    items: [
      {
        q: 'How do I report a problem or suggest an idea?',
        a: 'Use the "Report a problem / Suggest an idea" form in the footer of every page, or the Report a problem page. Messages go straight to the team.',
      },
      {
        q: 'How do I contact the team?',
        a: 'Use the Contact page. Leave an email if you want a reply — it is only used to answer you.',
      },
      {
        q: 'Do you check my licences or insurance?',
        a: 'No. The app does not do any legal, licensing or insurance checks. That stays your responsibility.',
      },
    ],
  },
];

export const FAQ_TOTAL = FAQ_GROUPS.reduce((sum, group) => sum + group.items.length, 0);
