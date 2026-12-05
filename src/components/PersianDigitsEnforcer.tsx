"use client";

import { useEffect } from "react";

const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "TEXTAREA", "INPUT", "CODE", "PRE", "NOSCRIPT"]);

function convertTextNode(node: Text) {
  const value = node.nodeValue;
  if (!value || !/[0-9]/.test(value)) return;
  const parent = node.parentElement;
  if (!parent) return;
  if (SKIP_TAGS.has(parent.tagName)) return;
  if (parent.closest("[data-keep-latin], .font-mono")) return;
  node.nodeValue = value.replace(/[0-9]/g, (d) => PERSIAN_DIGITS[Number(d)]);
}

function walkAndConvert(root: Node) {
  if (root.nodeType === Node.TEXT_NODE) {
    convertTextNode(root as Text);
    return;
  }
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let current = walker.nextNode();
  while (current) {
    convertTextNode(current as Text);
    current = walker.nextNode();
  }
}

export function PersianDigitsEnforcer() {
  useEffect(() => {
    walkAndConvert(document.body);

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === "characterData" && m.target.nodeType === Node.TEXT_NODE) {
          convertTextNode(m.target as Text);
        } else {
          m.addedNodes.forEach((n) => walkAndConvert(n));
        }
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    return () => observer.disconnect();
  }, []);

  return null;
}