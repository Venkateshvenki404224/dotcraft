# How the maths in DotCraft works

DotCraft turns a photo into a page of numbered circles you colour in. That sounds like art, but under the hood it is mostly maths you may already know from school: division, Pythagoras, ratios, averages and the distance formula. A few bigger ideas come from computer graphics.

Short on time, or explaining it to a child? Watch the [3½-minute video version](https://cdn.jsdelivr.net/gh/Venkateshvenki404224/dotcraft@main/.github/video/how-dotcraft-uses-maths.mp4) first.

[![Play the video: How maths makes dot art](../.github/video/poster.png)](https://cdn.jsdelivr.net/gh/Venkateshvenki404224/dotcraft@main/.github/video/how-dotcraft-uses-maths.mp4)

This page walks through each idea the way a maths video would:

> **The problem** → **the picture** → **the idea** → **the formula** → **a worked example** → **where DotCraft uses it**

Every picture here was drawn by DotCraft's own code ([`scripts/make_math_figures.py`](../scripts/make_math_figures.py)), and every number on them was calculated, not typed in.

<img src="math/00-big-picture.png" width="900" alt="Photo, 24 colours, circles, numbered colouring sheet">

| Step | What happens | Maths behind it |
| :-- | :-- | :-- |
| 1 | Lay out the circles on the paper | Division, floor, Pythagoras |
| 2 | Make sure they print at the right size | Ratios and unit conversion |
| 3 | Choose the best 24 colours | Averages (K-means) and 3D distance |
| 4 | Decide each circle's colour | Weighted averages, nearest distance, error sharing |
| 5 | Work out the cost of a book | Percentages |

---

## 1. How many circles fit in a row?

**The problem.** The page is 30 mm wide. Each circle is 5 mm across, with a 0.5 mm gap between circles. How many fit?

<img src="math/01-fit-circles.png" width="900" alt="Five 5 mm circles in a 30 mm strip">

**The idea.** Each circle "uses" its own width plus one gap. We call that the **pitch**:

```
pitch = circle + gap = 5 + 0.5 = 5.5 mm
```

You might guess 30 ÷ 5.5 = 5.45 circles. But the **last circle doesn't need a gap after it**. Think of a fence: 5 posts need only 4 panels between them. So we place the first circle, then count how many more pitches fit after it:

```
circles = floor( (width − circle) ÷ pitch ) + 1
        = floor( (30 − 5) ÷ 5.5 ) + 1
        = floor( 4.55 ) + 1
        = 4 + 1 = 5
```

`floor` means "round **down**". You can't print 0.55 of a circle, so you throw the fraction away.

**Centring.** Five circles use 5 + 4 × 5.5 = 27 mm, which leaves 3 mm spare. DotCraft splits it equally, 1.5 mm on each side, so the artwork sits in the middle of the page.

**Where DotCraft uses it.** Every page, for columns *and* rows. A real A5 page (148 × 210 mm) with 5 mm margins has 138 × 200 mm to work with:

```
columns = floor((138 − 5) ÷ 5.5) + 1 = floor(24.18) + 1 = 25
rows    = floor((200 − 5) ÷ 5.5) + 1 = floor(35.45) + 1 = 36
circles = 25 × 36 = 900
```

> **Where you learn this:** division and rounding in middle school; the "fence post" puzzle shows up in many aptitude books.

---

## 2. The honeycomb trick: where does √3/2 come from?

**The problem.** Can we fit *more* circles on the same page?

<img src="math/02-square-vs-hex.png" width="900" alt="Square grid 49 circles vs honeycomb 52 circles, with the triangle proof">

**The idea.** In a square grid every circle sits directly above another. If you **shift every other row by half a circle**, the circles drop into the dips between the row above. This is how oranges stack in a crate and how bees build honeycombs.

How much closer do the rows get? Look at three neighbouring circle centres: they make an **equilateral triangle** with every side equal to the pitch `s`. The gap between rows is the triangle's **height `h`**.

Cut the triangle in half and you get a right-angled triangle, so we can use **Pythagoras**:

```
h² + (s/2)² = s²
h²          = s² − s²/4 = ¾ s²
h           = s × √3 / 2  ≈  0.866 × s
```

**Worked example.** With 5.5 mm pitch: `h = 5.5 × 0.866 = 4.76 mm`. Rows are now 4.76 mm apart instead of 5.5 mm, about 13% closer.

```
rows (honeycomb) = floor((200 − 5) ÷ 4.763) + 1 = floor(40.94) + 1 = 41
```

The shifted rows have one fewer circle (24 instead of 25) so they don't poke past the margin:

```
21 rows × 25 + 20 rows × 24 = 525 + 480 = 1,005 circles   (square grid: 900)
```

**Where DotCraft uses it.** The **Hexagonal** button under *Dot geometry*.

> **Where you learn this:** Pythagoras' theorem and equilateral triangles, secondary-school geometry (around class 9–10).

---

## 3. Millimetres, points and pixels

**The problem.** We think in millimetres. A PDF counts in **points**, and an image counts in **pixels**. If we convert wrongly, a "5 mm" circle prints at 4.6 mm and the colouring sheet doesn't match the colour key.

<img src="math/03-units.png" width="900" alt="One inch as 25.4 mm, 72 points and 300 pixels">

**The idea.** All three are ways of cutting up **one inch**:

```
1 inch = 25.4 mm = 72 points = 300 pixels (at 300 DPI)
```

So converting is just a ratio, like converting rupees to dollars:

```
points = mm × 72 ÷ 25.4
pixels = mm × DPI ÷ 25.4
```

**Worked example.**
- 5 mm → 5 × 72 ÷ 25.4 = **14.17 points**
- 5 mm at 300 DPI → 5 × 300 ÷ 25.4 = 59.06 → **60 pixels** (rounded up, so nothing gets cut off)

**Where DotCraft uses it.** DotCraft stores every size in millimetres and converts only at the last moment, when it writes the PDF or PNG. That is why the app says "print at 100% / Actual size": the maths is exact, as long as the printer doesn't shrink the page.

> **Where you learn this:** ratio, proportion and unit conversion, middle school maths and physics.

---

## 4. How different do two colours look?

**The problem.** A computer stores each colour as three numbers, **R**ed, **G**reen and **B**lue, each from 0 to 255. To pick the closest pen for a circle, we need to measure how different two colours are.

**First try: the distance formula.** A colour is three numbers, so think of it as a point in 3D space and measure the straight line between two points, just like the distance between two corners of a room:

```
distance = √( (R₁−R₂)² + (G₁−G₂)² + (B₁−B₂)² )
```

**The catch.** Our eyes don't see RGB numbers evenly:

<img src="math/04-colour-distance.png" width="900" alt="Yellow pair: RGB distance 60, looks the same. Navy pair: RGB distance 40, clearly different.">

- The yellow pair is **60 apart** in RGB, but they look almost the same.
- The navy pair is only **40 apart**, but they look clearly different.

So RGB distance gets the answer backwards here.

**The fix: CIELAB.** In 1976, colour scientists (the CIE) designed a different set of three numbers so that **equal distances look equally different** to a human:

| Number | Meaning |
| :-- | :-- |
| **L\*** | lightness: 0 = black, 100 = white |
| **a\*** | green (−) ↔ red (+) |
| **b\*** | blue (−) ↔ yellow (+) |

We use exactly the same distance formula, just with these three numbers. The answer is called **ΔE** ("delta E", which means "difference in colour"):

```
ΔE = √( (L₁−L₂)² + (a₁−a₂)² + (b₁−b₂)² )
```

Now the yellow pair scores **ΔE 9.3** (small) and the navy pair **ΔE 33.4** (big), which matches what your eyes say. As a rough guide, ΔE below 2 is hard to see, and ΔE above 10 is clearly a different colour.

> **Where you learn this:** the 3D distance formula in senior-secondary coordinate geometry (around class 11). CIELAB itself is taught in computer-graphics and design courses.

---

## 5. Picking the pen for one circle

**The problem.** A circle on the girl's cheek has a peachy skin colour. Which pen in the palette should it use?

<img src="math/05-nearest-colour.png" width="900" alt="ΔE from the circle colour to five pens; Tan wins with 8.7">

**The idea.** Measure ΔE from the circle's colour to **every** pen and pick the **smallest**. That's all. Tan wins with 8.7; the next closest, Cream, is more than three times further away at 28.2.

**Where DotCraft uses it.** Every circle on every page: a 2 mm A5 photo page has 4,400 circles, each compared with 24 colours, so about 105,600 distance calculations. A computer does that in a blink. The winner's number (1–24) is printed inside the circle.

---

## 6. Choosing the 24 colours: K-means

**The problem.** A photo can contain over a million different colours. Which 24 should we keep?

**The idea**, shown with just 6 pixels and 2 colours. Each pixel is only a brightness here, so they sit on a number line:

<img src="math/06-kmeans.png" width="900" alt="K-means rounds moving centres from 10 and 60 to 30 and 213.3">

1. **Start** with two guesses, C1 = 10 and C2 = 60.
2. **Join:** every pixel joins the centre it is closest to. Pixel 30 is 20 away from C1 and 30 away from C2, so it joins C1.
3. **Move:** each centre moves to the **average** of the pixels that joined it.
   - C1 = (10 + 30) ÷ 2 = **20**
   - C2 = (50 + 190 + 210 + 240) ÷ 4 = **172.5**
4. **Repeat.** Now pixel 50 is closer to C1, so it switches sides. C1 = (10 + 30 + 50) ÷ 3 = **30**, C2 = (190 + 210 + 240) ÷ 3 = **213.3**.
5. **Stop** when nothing moves. The final centres, 30 (a dark grey) and 213 (a light grey), are our 2 colours.

That's **K-means** ("K averages"): *join the nearest, move to the average, repeat.* Each round can only make the total squared distance from pixels to their centres smaller or keep it the same, so it always settles down.

**Where DotCraft uses it.** On real photos it is the same idea in 3D (L\*, a\*, b\*) with 24 centres instead of 2. To keep it fast, DotCraft uses 10,000 random pixels rather than all of them. The randomness is fixed (seed 42), so the same photo always gives the same palette. Finally the colours are sorted dark to light, so colour 1 is always the darkest.

More centres keep more detail:

<img src="math/07-more-colours.png" width="900" alt="Girl with a Pearl Earring with 4, 8 and 24 colours">

> **Where you learn this:** averages (mean) in school; K-means itself is usually the first "machine learning" algorithm taught in college data-science courses.

---

## 7. One pixel, or the whole circle? (weighted average)

**The problem.** A 2 mm circle covers lots of photo pixels. Which one decides its colour?

<img src="math/08-area-average.png" width="900" alt="Centre pixel is 250, weighted average is 99; point sampling looks speckled, area averaging looks smooth">

**The naive way** reads only the **centre pixel**. In the example, a thin bright brush-stroke runs exactly through the centre, so the circle becomes bright (250), even though almost the whole area is dark (60). Across a whole picture this makes the result look **speckled** (bottom left).

**The better way** takes a **weighted average** of the area: pixels near the centre count more, pixels near the edge count less.

```
weighted average = Σ (pixel × weight) ÷ Σ (weight)
                 = (60×0.14 + 60×0.32 + … + 250×1.00 + … + 60×0.14) ÷ 4.90
                 ≈ 99
```

(Σ, "sigma", just means "add them all up".)

The weights follow a **bell curve**, the same shape as the normal distribution from statistics, called a **Gaussian**. The width of the bell matches the size of the circle:

```
σ (bell width) = circle diameter in pixels ÷ 4
```

For a 2 mm circle on a page where 1 mm = 5 pixels: σ = 2 × 5 ÷ 4 = 2.5 pixels.

**Where DotCraft uses it.** The default *smooth photo sampling* setting. It is why a face is still recognisable with 2 mm circles: the circle on an eye represents the whole eye area, not one random pixel.

> **Where you learn this:** mean and weighted mean in school statistics; the normal distribution in senior-secondary or college statistics; "blur filters" in image-processing courses.

---

## 8. Making grey from black and white (error diffusion)

**The problem.** Suppose you only have **two** pens, dark and light, but the picture fades smoothly from dark to light. Rounding each circle to the nearest pen gives a hard jump in the middle (top strip below). Can we do better?

<img src="math/09-dithering.png" width="900" alt="Floyd–Steinberg weights, a grey patch made of black and white, and a gradient with and without error diffusion">

**The idea: don't throw your mistakes away, pass them on.** This is the **Floyd–Steinberg** method (1976):

1. A circle should be grey **100** (on a 0–255 scale). It's nearer black (0) than white (255), so it becomes **black**.
2. That's a **mistake of 100**: the circle is darker than it should be.
3. Share the mistake with the circles not done yet, in fixed parts: **7/16** to the right, **3/16**, **5/16** and **1/16** to the row below.
4. The next circle was also 100. It now gets 100 + 7/16 × 100 = **143.75**, which is nearer white, so it becomes **white**.

Because 7 + 3 + 5 + 1 = 16, the whole mistake is passed on and nothing is lost. **On average the area stays the right brightness.**

**Check it.** In the 8 × 4 patch of grey 100, 12 of 32 circles end up white, which is **38%**. The true grey is 100 ÷ 255 = **39%** of the way to white. The average comes out almost exactly right.

**Where DotCraft uses it.** The optional *dithering* setting, worked out in Lab colours. DotCraft passes mistakes along its real circle rows, including the shifted rows of a honeycomb grid.

> **Where you learn this:** fractions; the method itself is taught in computer-graphics courses.

---

## 9. The money maths: what does a book cost?

DotCraft's book builder estimates production costs. With the app's default (editable) prices for a 10-page book:

```
sheets    = 10 activity + 2 colour + 1 instruction + 1 cover = 14
paper     = 14 × ₹2                                         = ₹28
printing  = 10 × ₹5 + 2 × ₹12 + 1 × ₹2 + ₹20 cover            = ₹96
direct    = 28 + 96 + ₹25 binding + ₹10 packing + ₹15 labour  = ₹174
wastage   = 5% of 174                                        = ₹8.70
unit cost = 174 + 8.70 (+ shipping, then + GST if any)        = ₹182.70
profit    = ₹299 selling price − ₹182.70                       = ₹116.30
margin    = 116.30 ÷ 299 × 100                               = 38.9%
```

**Break-even price** = the unit cost (₹182.70). Sell for less and you lose money on every book.

Wastage is a percentage because some printed sheets always get spoiled. GST is applied last because it is charged on the full amount before tax.

> **Where you learn this:** percentages and profit and loss in middle school; cost sheets and break-even in commerce and accountancy.

---

## Recap

| DotCraft question | Maths | Where you learn it |
| :-- | :-- | :-- |
| How many circles fit? | `floor((space − circle) ÷ pitch) + 1` | Division, rounding |
| Can we fit more? | `h = s × √3/2` | Pythagoras, equilateral triangles |
| Will it print the right size? | `points = mm × 72 ÷ 25.4` | Ratio and proportion |
| How different are two colours? | `ΔE = √(ΔL² + Δa² + Δb²)` | 3D distance formula |
| Which pen for this circle? | smallest ΔE | Comparing numbers |
| Which 24 colours? | K-means: join nearest, move to average | Mean; machine learning |
| Which pixel decides the colour? | `Σ(pixel × weight) ÷ Σ(weight)` | Weighted mean, bell curve |
| Smooth fades with few pens? | pass on 7/16, 3/16, 5/16, 1/16 of the mistake | Fractions |
| What does a book cost? | `(direct × (1 + wastage%) + shipping) × (1 + GST%)` | Percentages, profit and loss |

---

## Try it yourself

Pause and work these out, then check the answers.

1. An **A4** page is 210 × 297 mm. With 5 mm margins, 5 mm circles and a 0.5 mm gap, how many circles fit?
2. How many PDF points is a **3 mm** circle?
3. In the K-means example, what would happen if you started with C1 = 10 and C2 = 240?

<details>
<summary>Answers</summary>

1. Space = 200 × 287 mm. Columns = floor((200 − 5) ÷ 5.5) + 1 = floor(35.45) + 1 = **36**. Rows = floor((287 − 5) ÷ 5.5) + 1 = floor(51.27) + 1 = **52**. Total = 36 × 52 = **1,872** circles. (DotCraft's engine gives the same answer.)
2. 3 × 72 ÷ 25.4 = **8.50 points**.
3. Pixels 10, 30, 50 join C1 and 190, 210, 240 join C2 straight away. C1 moves to 30 and C2 to 213.3, and the next round nothing moves. You reach the **same answer in fewer rounds**: a good starting guess saves work, but K-means gets there either way here.

</details>

---

<sub>Paintings: Johannes Vermeer, *Girl with a Pearl Earring* (c. 1665), and Vincent van Gogh, *The Starry Night* (1889), both public domain via Wikimedia Commons. To redraw every figure: `PYTHONPATH=backend .venv/bin/python scripts/make_math_figures.py`.</sub>
