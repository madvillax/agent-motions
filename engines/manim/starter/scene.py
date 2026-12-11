"""Manim starter: a titled function graph that draws itself, then a highlighted point.
    manim -pql scene.py      (preview)
"""
from manim import (BLUE_C, DOWN, UP, YELLOW, Axes, Create, Dot, FadeIn, Scene, Text, Write, config)

config.background_color = "#0A0A0B"


class Explainer(Scene):
    def construct(self):
        title = Text("How fast does it grow?", font_size=44).to_edge(UP)
        self.play(Write(title), run_time=1.2)

        axes = Axes(x_range=[0, 5, 1], y_range=[0, 32, 8], x_length=8, y_length=4.5, tips=False).shift(DOWN * 0.5)
        graph = axes.plot(lambda x: 2 ** x, x_range=[0, 5], color=BLUE_C)
        # MathTex("y = 2^x") typesets better but needs a LaTeX install
        label = Text("y = 2ˣ", font_size=36, color=BLUE_C).move_to(axes.c2p(2.2, 22))

        self.play(Create(axes), run_time=1.0)
        self.play(Create(graph), FadeIn(label), run_time=2.0)
        dot = Dot(axes.c2p(5, 32), color=YELLOW)
        self.play(FadeIn(dot, scale=2), run_time=0.6)
        self.wait(1.2)
