# Forces on a Ramp Lab

An offline, standalone inclined-plane simulation. Open `index.html` in a modern browser; it has no external dependencies.

## Experiment

- Adjust ramp angle, block mass, and the coefficient of friction.
- Select **Start** to release the block; **Pause** freezes it and **Reset** restores the starting setup.
- Acceleration, speed, net force, and whether the block can slide are shown live. Switch between light and dark themes with the header button.

The model uses `mg sin θ` for the downhill component of gravity and `μmg cos θ` for kinetic friction. If gravity's downhill component does not exceed the friction limit, static friction holds the block at rest. For a sliding block, `a = g(sin θ − μ cos θ)`. The simulation assumes a uniform ramp, constant `g = 9.81 m/s²`, and no air resistance.
