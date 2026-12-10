"""Custom PlantDiseaseCNN architecture (identical to src/model/cnn.py)."""

from __future__ import annotations

from typing import List, Tuple

import torch
import torch.nn as nn
import torch.nn.functional as F


class ConvBlock(nn.Module):
    """Convolutional feature extraction block with BatchNorm, ReLU, and MaxPool2d."""

    def __init__(self, in_channels: int, out_channels: int, num_convs: int = 2) -> None:
        super().__init__()
        layers: List[nn.Module] = []
        current_in = in_channels
        for _ in range(num_convs):
            layers.extend(
                [
                    nn.Conv2d(
                        current_in,
                        out_channels,
                        kernel_size=3,
                        stride=1,
                        padding=1,
                        bias=False,
                    ),
                    nn.BatchNorm2d(out_channels),
                    nn.ReLU(inplace=True),
                ]
            )
            current_in = out_channels
        layers.append(nn.MaxPool2d(kernel_size=2, stride=2))
        self.block = nn.Sequential(*layers)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return self.block(x)


class PlantDiseaseCNN(nn.Module):
    """Custom 5-block CNN for 38-class plant leaf disease classification."""

    def __init__(
        self,
        num_classes: int = 38,
        in_channels: int = 3,
        dropout_features: float = 0.35,
        dropout_hidden: float = 0.25,
    ) -> None:
        super().__init__()
        self.num_classes = num_classes
        self.in_channels = in_channels

        self.block1 = ConvBlock(in_channels, 32, num_convs=2)
        self.block2 = ConvBlock(32, 64, num_convs=2)
        self.block3 = ConvBlock(64, 128, num_convs=2)
        self.block4 = ConvBlock(128, 256, num_convs=2)
        self.block5 = ConvBlock(256, 384, num_convs=1)

        self.global_pool = nn.AdaptiveAvgPool2d((1, 1))
        self.flatten = nn.Flatten(start_dim=1)
        self.classifier = nn.Sequential(
            nn.Dropout(p=dropout_features),
            nn.Linear(384, 256),
            nn.ReLU(inplace=True),
            nn.Dropout(p=dropout_hidden),
            nn.Linear(256, num_classes),
        )

    def forward_backbone(self, x: torch.Tensor) -> torch.Tensor:
        x = self.block1(x)
        x = self.block2(x)
        x = self.block3(x)
        x = self.block4(x)
        x = self.block5(x)
        x = self.global_pool(x)
        return self.flatten(x)

    def extract_features_and_logits(
        self, x: torch.Tensor
    ) -> Tuple[torch.Tensor, torch.Tensor]:
        pooled = self.forward_backbone(x)
        h = self.classifier[0](pooled)
        h = self.classifier[1](h)
        h = self.classifier[2](h)
        feat_norm = F.normalize(h, p=2, dim=1)
        logits = self.classifier[4](self.classifier[3](h))
        return feat_norm, logits

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        pooled = self.forward_backbone(x)
        return self.classifier(pooled)
