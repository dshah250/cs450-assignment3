import React, { Component } from "react";
import "./App.css";
import * as d3 from "d3";

class App extends Component {
  constructor(props) {
    super(props);
    this.state = {
      inputText: "",
      wordFrequency: [],
    };
  }

  componentDidMount() {
    this.renderChart();
  }
  componentDidUpdate() {
    this.renderChart();
  }

  getWordFrequency = (text) => {
    const commonWords = new Set([
      "the","and","a","an","in","on","at","for","with","about","as","by","to","of","from","that","which",
      "who","whom","this","these","those","it","its","they","their","them","we","our","ours","you","your",
      "yours","he","him","his","she","her","hers","us","theirs","i","me","my","myself","yourself","yourselves",
      "was","were","is","am","are","be","been","being","have","has","had","having","do","does","did","doing",
      "if","each","how","what","without","through","over","under","above","below","between","among","during",
      "before","after","until","while","off","out","into","against","amongst","throughout","despite","towards",
      "upon","isn't","aren't","wasn't","weren't","haven't","hasn't","hadn't","doesn't","didn't","don't","won't",
      "wouldn't","can't","couldn't","shouldn't","mustn't","needn't","daren't"
    ]);

    const words = text
      .toLowerCase()
      .replace(/[.,/#!$%^&*;:{}=_`~()]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .split(" ")
      .filter(Boolean);

    const filtered = words.filter(w => !commonWords.has(w));
    const freq = filtered.reduce((acc, w) => {
      acc[w] = (acc[w] || 0) + 1;
      return acc;
    }, {});

    return Object.entries(freq);
  };

  measureWidth(svg, text, fontSize) {
    const m = svg.append("text")
      .attr("class", "word")
      .style("visibility", "hidden")
      .attr("font-size", fontSize)
      .attr("x", -9999)
      .attr("y", -9999)
      .text(text);
    const w = m.node().getBBox().width;
    m.remove();
    return w;
  }

  renderChart() {
    const baseData = [...this.state.wordFrequency]
      .sort((a, b) => (b[1] - a[1]) || (a[0] < b[0] ? -1 : 1))
      .slice(0, 5);

    const svg = d3.select(".svg_parent");
    const width = 1000;
    const height = 400;

    svg
      .attr("width", width)
      .attr("height", height)
      .attr("viewBox", `0 0 ${width} ${height}`)
      .style("overflow", "visible"); 

    if (baseData.length === 0) {
      svg.selectAll("*").remove();
      return;
    }

    const counts = baseData.map(d => d[1]);
    const minC = d3.min(counts) ?? 1;
    const maxC = d3.max(counts) ?? 1;
    const fontScaleBase = d3.scaleLinear().domain([minC, maxC]).range([28, 140]);

    const LEFT_MARGIN  = 40;
    const RIGHT_MARGIN = 40;
    const avail = Math.max(1, width - LEFT_MARGIN - RIGHT_MARGIN);

    let sizes = baseData.map(d => fontScaleBase(d[1]));
    let widthsPx = baseData.map((d, i) => this.measureWidth(svg, d[0], sizes[i]));

    const n = widthsPx.length;
    const largestSize = d3.max(sizes) || 28;
    const MIN_GAP = Math.max(24, largestSize * 0.08); 
    const GAP_FLOOR = 8; 

    let sumW = widthsPx.reduce((a, b) => a + b, 0);
    let minNeeded = sumW + (n > 1 ? (n - 1) * MIN_GAP : 0);

    if (minNeeded > avail) {
      const factor = avail / minNeeded;
      sizes = sizes.map(s => Math.max(8, s * factor));
      widthsPx = baseData.map((d, i) => this.measureWidth(svg, d[0], sizes[i]));
      sumW = widthsPx.reduce((a, b) => a + b, 0);
    }

    let gap = n > 1 ? (avail - sumW) / (n - 1) : 0;
    if (gap < GAP_FLOOR) gap = GAP_FLOOR; 
    let tSpan = sumW + (n - 1) * gap;
    if (tSpan > avail) {
      const compress = avail / tSpan;
      gap *= compress;
      tSpan = sumW + (n - 1) * gap; 
    }

    const leftStart = LEFT_MARGIN + (avail - tSpan) / 2;
    const lefts = new Array(n).fill(0);
    lefts[0] = leftStart;
    for (let i = 1; i < n; i++) {
      lefts[i] = lefts[i - 1] + widthsPx[i - 1] + gap;
    }

    const yPos = height / 2;
    const data = baseData.map((d, i) => ({
      word: d[0],
      count: d[1],
      size: sizes[i],
      x: lefts[i],  
      y: yPos
    }));

    const t = d3.transition().duration(900).ease(d3.easeCubicOut);

    const words = svg.selectAll("text.word").data(data, d => d.word);

    words.exit().transition(t).style("opacity", 0).remove();

    words
      .transition(t)
      .attr("x", d => d.x)
      .attr("y", d => d.y)
      .attr("font-size", d => d.size);

    words
      .enter()
      .append("text")
      .attr("class", "word")
      .attr("text-anchor", "start") 
      .attr("x", d => d.x)
      .attr("y", d => d.y)
      .attr("font-size", 1)
      .style("opacity", 0)
      .text(d => d.word)
      .transition(t)
      .style("opacity", 1)
      .attr("font-size", d => d.size);
  }

  handleGenerate = () => {
    const wf = this.getWordFrequency(this.state.inputText);
    this.setState({ wordFrequency: wf });
  };

  render() {
    return (
      <div className="parent">
        <div className="child1" style={{ width: 1000 }}>
          <textarea
            id="input_field"
            style={{ height: 150, width: 1000 }}
            value={this.state.inputText}
            onChange={(e) => this.setState({ inputText: e.target.value })}
            placeholder="Paste text here…"
          />
          <button
            type="button"
            style={{ marginTop: 10, height: 40, width: 1000 }}
            onClick={this.handleGenerate}
          >
            Generate WordCloud
          </button>
        </div>

        <div className="child2">
          <svg className="svg_parent" />
        </div>
      </div>
    );
  }
}

export default App;