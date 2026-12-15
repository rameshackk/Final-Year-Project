# Trust Score & Algorithmic Design (C2)

## Mathematical Formula
$$TrustScore = 100 \times \text{clamp}(0.25V + 0.30Q + 0.20C + 0.15R - 0.10P, 0, 1)$$

### Components:
- **$V$ (Verification Tier):** $0.0, 0.3, 0.6, 1.0$ based on tier.
- **$Q$ (Wilson Lower Bound):**
  $$p = \frac{\bar{r} - 1}{4}, \quad Q = \frac{p + \frac{z^2}{2n} - z \sqrt{\frac{p(1-p) + z^2/(4n)}{n}}}{1 + \frac{z^2}{n}}, \quad z = 1.96$$
- **$C$ (Completion Reliability):**
  $$C = \frac{\text{completed}}{\text{completed} + \text{noShows} + \text{lateCancels}}$$
- **$R$ (Volume Saturation):**
  $$R = \min\left(1, \frac{\ln(1 + n)}{\ln(1 + 25)}\right)$$
- **$P$ (Penalties):**
  $$P = \min(1, 0.3 \times \text{disputes} + 0.5 \times \text{fraudFlags} + 0.2 \times \text{reports})$$

### Time Decay:
Session weights decay with $\lambda = \frac{\ln(2)}{180}$:
$$w(t) = e^{-\lambda \cdot \Delta t}$$
