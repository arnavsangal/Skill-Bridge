const fs = require("fs");
const path = require("path");
const { parse } = require("node-html-parser");
const {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  HeadingLevel,
  ImageRun,
  Packer,
  PageBreak,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} = require("docx");

const projectRoot = __dirname;
const outputDir = path.join(projectRoot, "report_output");
const htmlPath = path.join(outputDir, "SkillBridge_Final_Project_Report.html");
const docxPath = path.join(outputDir, "SkillBridge_Final_Project_Report.docx");
const logoPath = path.join(projectRoot, "frontend", "src", "assets", "skillbridge-logo.png");

const FONT = "Times New Roman";

function cleanText(text) {
  return (text || "").replace(/\s+/g, " ").trim();
}

function textRunsFromNode(node, style = {}) {
  if (!node) {
    return [];
  }

  if (node.nodeType === 3) {
    const text = node.rawText || node.text || "";
    if (!text) {
      return [];
    }
    return [
      new TextRun({
        text,
        font: FONT,
        size: 24,
        bold: !!style.bold,
        italics: !!style.italics,
      }),
    ];
  }

  const tag = (node.tagName || "").toLowerCase();
  if (tag === "br") {
    return [new TextRun({ break: 1, font: FONT, size: 24 })];
  }

  const nextStyle = {
    ...style,
    bold: style.bold || tag === "strong" || tag === "b",
    italics: style.italics || tag === "em" || tag === "i",
  };

  let runs = [];
  for (const child of node.childNodes || []) {
    runs = runs.concat(textRunsFromNode(child, nextStyle));
  }
  return runs;
}

function paragraphFromText(text, opts = {}) {
  const cleaned = cleanText(text);
  return new Paragraph({
    alignment: opts.alignment || AlignmentType.JUSTIFIED,
    spacing: opts.spacing || { after: 160, line: 360 },
    heading: opts.heading,
    pageBreakBefore: !!opts.pageBreakBefore,
    children: [
      new TextRun({
        text: cleaned,
        font: FONT,
        size: opts.size || 24,
        bold: !!opts.bold,
        italics: !!opts.italics,
      }),
    ],
  });
}

function extractListParagraphs(listNode, ordered = false) {
  const items = (listNode.childNodes || []).filter(
    (child) => (child.tagName || "").toLowerCase() === "li",
  );

  return items.map((item, index) => {
    const label = ordered ? `${index + 1}. ` : "• ";
    const itemText = cleanText(item.text);
    return new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { after: 120, line: 360 },
      indent: { left: 360, hanging: 180 },
      children: [
        new TextRun({
          text: `${label}${itemText}`,
          font: FONT,
          size: 24,
        }),
      ],
    });
  });
}

function rowsFromTableNode(tableNode) {
  const rows = [];

  function visit(node) {
    if (!node || !node.childNodes) {
      return;
    }
    for (const child of node.childNodes) {
      const tag = (child.tagName || "").toLowerCase();
      if (tag === "tr") {
        rows.push(child);
      } else {
        visit(child);
      }
    }
  }

  visit(tableNode);
  return rows;
}

function paragraphsFromCell(cell) {
  const blocks = parseChildren(cell, { inTable: true });
  const filtered = blocks.filter((block) => block instanceof Paragraph || block instanceof Table);
  if (filtered.length > 0) {
    return filtered;
  }
  return [
    paragraphFromText(cell.text, {
      alignment: AlignmentType.LEFT,
      spacing: { after: 80, line: 300 },
    }),
  ];
}

function tableFromNode(tableNode) {
  const rows = rowsFromTableNode(tableNode).map((rowNode) => {
    const cellNodes = (rowNode.childNodes || []).filter((child) => {
      const tag = (child.tagName || "").toLowerCase();
      return tag === "td" || tag === "th";
    });

    return new TableRow({
      children: cellNodes.map((cellNode) => {
        const tag = (cellNode.tagName || "").toLowerCase();
        const colSpan = parseInt(cellNode.getAttribute("colspan") || "1", 10);
        return new TableCell({
          columnSpan: Number.isFinite(colSpan) ? colSpan : 1,
          shading:
            tag === "th"
              ? {
                  fill: "EAEAEA",
                }
              : undefined,
          width: { size: 20, type: WidthType.PERCENTAGE },
          children: paragraphsFromCell(cellNode),
        });
      }),
    });
  });

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows,
    borders: {
      top: { style: BorderStyle.SINGLE, size: 1, color: "444444" },
      bottom: { style: BorderStyle.SINGLE, size: 1, color: "444444" },
      left: { style: BorderStyle.SINGLE, size: 1, color: "444444" },
      right: { style: BorderStyle.SINGLE, size: 1, color: "444444" },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 1, color: "444444" },
      insideVertical: { style: BorderStyle.SINGLE, size: 1, color: "444444" },
    },
  });
}

function paragraphForHeading(node, opts = {}) {
  const tag = (node.tagName || "").toLowerCase();
  const text = cleanText(node.text);
  const headingMap = {
    h1: { heading: HeadingLevel.HEADING_1, size: 32, align: AlignmentType.CENTER, bold: true },
    h2: { heading: HeadingLevel.HEADING_2, size: 28, align: AlignmentType.LEFT, bold: true },
    h3: { heading: HeadingLevel.HEADING_3, size: 26, align: AlignmentType.LEFT, bold: true },
  };
  const map = headingMap[tag] || headingMap.h3;
  return new Paragraph({
    heading: map.heading,
    alignment: opts.alignment || map.align,
    spacing: { before: 200, after: 140, line: 360 },
    pageBreakBefore: !!opts.pageBreakBefore,
    children: [
      new TextRun({
        text,
        font: FONT,
        size: map.size,
        bold: map.bold,
      }),
    ],
  });
}

function parseElement(node, context = {}) {
  const tag = (node.tagName || "").toLowerCase();
  const classList = node.classList ? Array.from(node.classList.values()) : [];

  if (tag === "div" && classList.includes("page-break")) {
    return [new Paragraph({ children: [new PageBreak()] })];
  }

  if (tag === "img") {
    if (!fs.existsSync(logoPath)) {
      return [];
    }
    const image = fs.readFileSync(logoPath);
    return [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 200 },
        children: [
          new ImageRun({
            data: image,
            type: "png",
            transformation: { width: 240, height: 100 },
          }),
        ],
      }),
    ];
  }

  if (tag === "h1" || tag === "h2" || tag === "h3") {
    const align = context.center ? AlignmentType.CENTER : undefined;
    return [paragraphForHeading(node, { alignment: align })];
  }

  if (tag === "p") {
    const children = textRunsFromNode(node);
    const caption =
      classList.includes("table-caption") ||
      classList.includes("figure-caption") ||
      classList.includes("cover-subtitle") ||
      classList.includes("submitted-label") ||
      classList.includes("advisor-line") ||
      classList.includes("university-line");
    const paragraph = new Paragraph({
      alignment: caption || context.center ? AlignmentType.CENTER : AlignmentType.JUSTIFIED,
      spacing: { after: 160, line: 360 },
      children:
        children.length > 0
          ? children
          : [
              new TextRun({
                text: cleanText(node.text),
                font: FONT,
                size: 24,
              }),
            ],
    });
    return [paragraph];
  }

  if (tag === "ul") {
    return extractListParagraphs(node, false);
  }

  if (tag === "ol") {
    return extractListParagraphs(node, true);
  }

  if (tag === "table") {
    return [tableFromNode(node)];
  }

  if (tag === "div") {
    const nextContext = {
      ...context,
      center: context.center || classList.includes("cover-page"),
    };
    return parseChildren(node, nextContext);
  }

  return parseChildren(node, context);
}

function parseChildren(parent, context = {}) {
  let blocks = [];
  for (const child of parent.childNodes || []) {
    if (child.nodeType === 3) {
      const text = cleanText(child.rawText || child.text || "");
      if (text) {
        blocks.push(
          paragraphFromText(text, {
            alignment: context.center ? AlignmentType.CENTER : AlignmentType.JUSTIFIED,
          }),
        );
      }
      continue;
    }

    blocks = blocks.concat(parseElement(child, context));
  }
  return blocks;
}

async function main() {
  if (!fs.existsSync(htmlPath)) {
    throw new Error(`Source HTML not found: ${htmlPath}`);
  }

  const html = fs.readFileSync(htmlPath, "utf8");
  const root = parse(html, {
    comment: false,
    lowerCaseTagName: false,
  });
  const body = root.querySelector("body");
  if (!body) {
    throw new Error("Could not find <body> in report HTML.");
  }

  const children = parseChildren(body).filter(Boolean);

  const doc = new Document({
    creator: "OpenAI Codex",
    title: "SkillBridge Final Project Report",
    description: "B.Tech major project report for SkillBridge",
    styles: {
      default: {
        document: {
          run: {
            font: FONT,
            size: 24,
          },
          paragraph: {
            spacing: { line: 360, after: 160 },
          },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1700,
              right: 1700,
              bottom: 1700,
              left: 1700,
            },
          },
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: "SkillBridge Project Report",
                    font: FONT,
                    size: 20,
                    italics: true,
                  }),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync(docxPath, buffer);
  console.log(`Wrote ${docxPath}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
