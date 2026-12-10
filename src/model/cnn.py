"""Custom Convolutional Neural Network built from scratch in PyTorch.

No pretrained weights, transfer learning, or external CNN architectures
(such as torchvision.models or timm) are used anywhere in this module.
"""

from __future__ import annotations

from typing import Dict, List, Tuple

import torch
import torch.nn as nn
import torch.nn.functional as F


class ConvBlock(nn.Module):
    """Two-layer or single-layer convolutional feature extraction block.

    Applies Conv2d -> BatchNorm2d -> ReLU (repeated `num_convs` times)
    followed by MaxPool2d(kernel_size=2, stride=2).
    """

    def __init__(
        self,
        in_channels: int,
        out_channels: int,
        num_convs: int = 2,
    ) -> None:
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
    """Custom 5-block CNN for 38-class plant leaf disease classification.

    Architecture (for 3 x 160 x 160 RGB input):
        - Block 1: 3 -> 32 (2x Conv3x3 + BN + ReLU + MaxPool2)   -> 32 x 80 x 80
        - Block 2: 32 -> 64 (2x Conv3x3 + BN + ReLU + MaxPool2)  -> 64 x 40 x 40
        - Block 3: 64 -> 128 (2x Conv3x3 + BN + ReLU + MaxPool2) -> 128 x 20 x 20
        - Block 4: 128 -> 256 (2x Conv3x3 + BN + ReLU + MaxPool2)-> 256 x 10 x 10
        - Block 5: 256 -> 384 (1x Conv3x3 + BN + ReLU + MaxPool2)-> 384 x 5 x 5
        - Global Pool: AdaptiveAvgPool2d((1, 1)) + Flatten       -> 384
        - Classifier: Dropout(0.35) -> Linear(384, 256) -> ReLU
                      -> Dropout(0.25) -> Linear(256, num_classes)
    """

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

        self._initialize_weights()

    def _initialize_weights(self) -> None:
        """Initialize all weights randomly from scratch using Kaiming normal."""
        for module in self.modules():
            if isinstance(module, nn.Conv2d):
                nn.init.kaiming_normal_(
                    module.weight, mode="fan_out", nonlinearity="relu"
                )
            elif isinstance(module, nn.BatchNorm2d):
                nn.init.ones_(module.weight)
                nn.init.zeros_(module.bias)
            elif isinstance(module, nn.Linear):
                nn.init.kaiming_normal_(module.weight, nonlinearity="relu")
                if module.bias is not None:
                    nn.init.zeros_(module.bias)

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

    def trace_shapes(
        self, input_size: Tuple[int, int, int, int] = (1, 3, 160, 160)
    ) -> List[Tuple[str, Tuple[int, ...]]]:
        """Trace and return intermediate tensor shapes for a dummy input."""
        shapes: List[Tuple[str, Tuple[int, ...]]] = []
        was_training = self.training
        self.eval()
        with torch.inference_mode():
            x = torch.randn(*input_size)
            shapes.append(("input", tuple(x.shape)))
            for name, layer in [
                ("block1", self.block1),
                ("block2", self.block2),
                ("block3", self.block3),
                ("block4", self.block4),
                ("block5", self.block5),
                ("global_pool", self.global_pool),
                ("flatten", self.flatten),
                ("classifier", self.classifier),
            ]:
                x = layer(x)
                shapes.append((name, tuple(x.shape)))
        self.train(was_training)
        return shapes


def count_parameters(model: nn.Module) -> Dict[str, int]:
    """Return total and trainable parameter counts."""
    total = sum(p.numel() for p in model.parameters())
    trainable = sum(p.numel() for p in model.parameters() if p.requires_grad)
    return {"total": total, "trainable": trainable}


def verify_architecture(
    num_classes: int = 38, image_size: int = 160
) -> List[Tuple[str, Tuple[int, ...]]]:
    """Instantiate PlantDiseaseCNN and verify all intermediate tensor shapes."""
    model = PlantDiseaseCNN(num_classes=num_classes)
    shapes = model.trace_shapes((2, 3, image_size, image_size))
    final_shape = shapes[-1][1]
    assert final_shape == (2, num_classes), (
        f"Expected output shape (2, {num_classes}), got {final_shape}"
    )
    return shapes
